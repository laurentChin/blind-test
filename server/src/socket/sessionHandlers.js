import * as logger from "../logger.js";
import {
  createSessionState,
  updateSessionSettings,
} from "../sessions/session.js";
import { takenAvatars } from "../players/players.js";
import {
  countdownInProgress,
  suspenseInProgress,
} from "../challenges/challenge.js";
import {
  GAME_MODE,
  DEFAULT_CHALLENGE_TIMER_SECONDS,
  DEFAULT_CHALLENGE_COOLDOWN_SECONDS,
  DEFAULT_ALMOST_POINTS,
  DEFAULT_FULL_POINTS,
  SESSION_NOT_FOUND,
} from "../constants.js";

export function registerSessionHandlers(io, socket, sessions, verboseOutput) {
  socket.on(
    "createSession",
    ({
      sessionUuid,
      mode,
      timerSeconds,
      cooldownSeconds,
      almostPoints,
      fullPoints,
      totalTracks,
    }) => {
      sessions.set(
        sessionUuid,
        createSessionState({
          mode,
          timerSeconds,
          cooldownSeconds,
          almostPoints,
          fullPoints,
          totalTracks,
        })
      );

      socket.join(sessionUuid);
    }
  );

  socket.on("updateSettings", ({ sessionUuid, ...settings }) => {
    const session = sessions.get(sessionUuid);
    const updated = session && updateSessionSettings(session, settings);

    if (updated) {
      socket.to(sessionUuid).emit("settingsUpdate", updated);
    }
  });

  socket.on("joinWaitingRoom", (sessionUuid, ack) => {
    if (verboseOutput) {
      logger.info(`joinWaitingRoom event received for session ${sessionUuid}`);
    }

    socket.join(sessionUuid);
    const session = sessions.get(sessionUuid);
    ack({
      // Lets a player's join screen tell "no one joined yet" apart from "this
      // session is gone" — the host's own config screen also calls this
      // before createSession, so a missing session can't be an error here.
      sessionExists: !!session,
      challengers: session ? Array.from(session.challengers.values()) : [],
      takenAvatars: session ? takenAvatars(session) : [],
      mode: session ? session.mode : GAME_MODE.CLASSIC,
      challengeTimerSeconds: session
        ? session.challengeTimerSeconds
        : DEFAULT_CHALLENGE_TIMER_SECONDS,
      challengeCooldownSeconds: session
        ? session.challengeCooldownSeconds
        : DEFAULT_CHALLENGE_COOLDOWN_SECONDS,
      almostPoints: session ? session.almostPoints : DEFAULT_ALMOST_POINTS,
      fullPoints: session ? session.fullPoints : DEFAULT_FULL_POINTS,
    });
  });

  socket.on("joinAfterRefresh", ({ sessionUuid, playerUuid }, callback) => {
    if (verboseOutput) {
      logger.info(`joinAfterRefresh event received for session ${sessionUuid}`);
    }

    const session = sessions.get(sessionUuid);
    if (!session) {
      // Closed while the client was away, or lost to a server restart —
      // answered explicitly so the client can send the user back home
      // instead of waiting forever on a session that will never respond.
      if (callback) {
        callback({ error: SESSION_NOT_FOUND });
      }
      return;
    }

    socket.join(sessionUuid);
    if (callback) {
      callback({
        challengers: Array.from(session.challengers.values()),
        mode: session.mode,
        challengeTimerSeconds: session.challengeTimerSeconds,
        challengeCooldownSeconds: session.challengeCooldownSeconds,
        almostPoints: session.almostPoints,
        fullPoints: session.fullPoints,
        // The round in progress (if any) — without this, a client that
        // reconnects mid-round has no way to know a challenge is locked,
        // that it already tried and failed this track, or what the
        // current track even is, and ends up permanently out of step
        // with the game until the next track starts.
        currentChallenger: session.currentChallenger,
        isExcluded: session.excludedPlayers.has(playerUuid),
        currentTrack: session.currentTrack,
        roundRevealed: session.roundRevealed,
        roundWinner: session.roundWinner,
        isPlaying: session.isPlaying,
        totalTracks: session.totalTracks,
        playedCount: session.playedCount,
        countdown: countdownInProgress(session),
        // "Et c’était…" still on, before the answer of a round nobody found.
        suspense: suspenseInProgress(session),
      });
    }
  });

  socket.on("closeSession", ({ sessionUuid }) => {
    if (sessions.has(sessionUuid)) {
      if (verboseOutput) {
        logger.info(
          `session ${sessionUuid} will be closed the following players will be disconnected`
        );

        console.table(
          Array.from(sessions.get(sessionUuid).challengers.values())
        );
      }

      clearTimeout(sessions.get(sessionUuid).challengeTimeoutHandle);
      sessions.delete(sessionUuid);
      io.to(sessionUuid).emit("sessionClosedByMaster");
      socket.leave(sessionUuid);
    }
  });
}
