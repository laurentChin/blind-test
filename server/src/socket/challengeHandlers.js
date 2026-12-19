import * as logger from "../logger.js";
import {
  canChallenge,
  lockChallenge,
  releaseChallengeAfterTimeout,
  applyScore,
  markWrongAnswer as markSessionWrongAnswer,
  clearChallenge as clearSessionChallenge,
  startNewChallenge as startSessionNewChallenge,
  startCountdown as startSessionCountdown,
  isNobodyLeft,
  revealWithoutWinner,
} from "../challenges/challenge.js";
import { GAME_MODE, SESSION_NOT_FOUND } from "../constants.js";

// Ends the round of a track nobody found, on every screen: "Et c’était…", then
// the answer. No challengerRelease here: the host's player would resume the
// music, which stays off until the host plays it again.
export function revealAnswerWithoutWinner(io, sessionUuid, session) {
  if (!revealWithoutWinner(session)) return false;

  clearTimeout(session.challengeTimeoutHandle);
  io.to(sessionUuid).emit("noWinnerReveal", {
    track: session.currentTrack,
    suspense: { seconds: session.suspense.seconds, elapsed: 0 },
  });

  return true;
}

export function registerChallengeHandlers(io, socket, sessions, verboseOutput) {
  socket.on("challenge", ({ sessionUuid, playerUuid }, callback) => {
    if (verboseOutput) {
      logger.info(
        `challenge event received for session ${sessionUuid} and player ${playerUuid}`
      );
    }

    const session = sessions.get(sessionUuid);

    // The session can be gone from memory (e.g. a server restart) while a
    // client still holds a stale sessionUuid from before it — reject rather
    // than crash the whole process on the next line.
    if (!session) {
      if (callback) {
        callback({ rejected: true, error: SESSION_NOT_FOUND });
      }
      return;
    }

    if (!canChallenge(session, playerUuid)) {
      if (callback) {
        callback({ rejected: true });
      }
      return;
    }

    lockChallenge(session, playerUuid);
    io.to(sessionUuid).emit("lockChallenge", playerUuid);

    clearTimeout(session.challengeTimeoutHandle);
    session.challengeTimeoutHandle = setTimeout(() => {
      releaseChallengeAfterTimeout(session, playerUuid);

      io.to(sessionUuid).emit("challengeTimedOut", playerUuid);

      if (verboseOutput) {
        logger.notice(
          `challengeTimedOut event has been emitted to session ${sessionUuid} for player ${playerUuid}`
        );
      }
    }, session.challengeTimerSeconds * 1000);

    if (callback) {
      callback({ rejected: false });
    }
  });

  socket.on("setScore", ({ sessionUuid, playerUuid, score, track }) => {
    if (verboseOutput) {
      logger.info(
        `setScore event received for session ${sessionUuid} with score ${score}`
      );
    }

    const session = sessions.get(sessionUuid);
    if (!session) return;

    const challengerUuid = playerUuid ?? session.currentChallenger;
    if (!session.challengers.has(challengerUuid)) return;
    // Too late: the round ended with nobody having found the track.
    if (session.mode === GAME_MODE.EVERYBODY_PLAYS && session.roundRevealed) {
      return;
    }

    clearTimeout(session.challengeTimeoutHandle);
    const challenger = applyScore(session, challengerUuid, score);

    if (verboseOutput) {
      logger.notice(
        `challenger ${challenger.name} will be update with score ${challenger.score}`
      );
    }

    io.to(sessionUuid).emit(
      "challengerRelease",
      Array.from(session.challengers.values())
    );

    if (verboseOutput) {
      logger.notice(
        `challengerRelease event has been emitted to session ${sessionUuid}`
      );
    }

    io.to(sessionUuid).emit("challengeResult", {
      score,
      track,
      winner: session.roundWinner,
    });

    if (verboseOutput) {
      logger.notice(
        `challengeResult event has been emitted to session ${sessionUuid} with score ${score}`
      );
    }

    // A correct answer no longer auto-advances the track: challengeResult
    // above puts everyone on the answer-reveal screen (see Play.jsx), and in
    // everybodyPlays mode only the host can move on from there, via the
    // startNewChallenge handler below (which clears excludedPlayers itself).
  });

  // A player self-reports a wrong answer: unlike setScore above, this never
  // advances the track — everyone else still gets a shot at the same song.
  // Only relevant to "everybodyPlays" sessions, where there's no game master
  // to judge the answer instead.
  socket.on("markWrongAnswer", ({ sessionUuid, playerUuid }) => {
    if (verboseOutput) {
      logger.info(
        `markWrongAnswer event received for session ${sessionUuid} and player ${playerUuid}`
      );
    }

    const session = sessions.get(sessionUuid);
    if (!session) return;

    clearTimeout(session.challengeTimeoutHandle);
    markSessionWrongAnswer(session, playerUuid);

    // Before anything else, so that the host's device can boo the player and
    // keep the music back until the booing is over.
    io.to(sessionUuid).emit("wrongAnswer", playerUuid);

    // That was the last player who could still find it.
    if (isNobodyLeft(session)) {
      revealAnswerWithoutWinner(io, sessionUuid, session);

      if (verboseOutput) {
        logger.notice(
          `noWinnerReveal event has been emitted to session ${sessionUuid} (everyone answered wrong)`
        );
      }
      return;
    }

    io.to(sessionUuid).emit(
      "challengerRelease",
      Array.from(session.challengers.values())
    );

    if (verboseOutput) {
      logger.notice(
        `challengerRelease event has been emitted to session ${sessionUuid} (wrong answer)`
      );
    }
  });

  // Sent by the host's screen, which drives the music: the host skipped a track
  // nobody found yet, or it ran to its end. everybodyPlays only.
  socket.on("revealAnswer", ({ sessionUuid }) => {
    if (verboseOutput) {
      logger.info(`revealAnswer event received for session ${sessionUuid}`);
    }

    const session = sessions.get(sessionUuid);
    if (!session) return;

    if (revealAnswerWithoutWinner(io, sessionUuid, session) && verboseOutput) {
      logger.notice(
        `noWinnerReveal event has been emitted to session ${sessionUuid}`
      );
    }
  });

  socket.on("clearChallenge", ({ sessionUuid }) => {
    if (verboseOutput) {
      logger.info(`clearChallenge event received for session ${sessionUuid}`);
    }

    const session = sessions.get(sessionUuid);
    clearTimeout(session.challengeTimeoutHandle);
    clearSessionChallenge(session);

    io.to(sessionUuid).emit(
      "challengerRelease",
      Array.from(session.challengers.values())
    );

    if (verboseOutput) {
      logger.notice(
        `challengerRelease event has been emitted to session ${sessionUuid} (manual clear)`
      );
    }
  });

  // Sent by the client driving the music, which starts the track once the
  // countdown every player sees is over.
  socket.on("startCountdown", ({ sessionUuid, seconds, kind }) => {
    if (verboseOutput) {
      logger.info(`startCountdown received for session ${sessionUuid}`);
    }

    const session = sessions.get(sessionUuid);
    if (!session) return;

    clearTimeout(session.challengeTimeoutHandle);
    startSessionCountdown(session, { seconds, kind });

    io.to(sessionUuid).emit("countdownStarted", { seconds, kind });

    if (verboseOutput) {
      logger.notice(
        `countdownStarted event has been emitted to session ${sessionUuid}`
      );
    }
  });

  socket.on("startNewChallenge", sessionUuid => {
    if (verboseOutput) {
      logger.info(`startNewChallenge received for session ${sessionUuid}`);
    }

    const session = sessions.get(sessionUuid);
    if (session) {
      startSessionNewChallenge(session);
    }

    io.to(sessionUuid).emit("startNewChallenge");

    if (verboseOutput) {
      logger.notice(
        `startNewChallenge event has been emitted to session ${sessionUuid}`
      );
    }
  });
}
