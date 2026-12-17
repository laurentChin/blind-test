import {
  GAME_MODE,
  DEFAULT_CHALLENGE_TIMER_SECONDS,
  DEFAULT_CHALLENGE_COOLDOWN_SECONDS,
  DEFAULT_ALMOST_POINTS,
  DEFAULT_FULL_POINTS,
  DEFAULT_TOTAL_TRACKS,
} from "../constants.js";

// Builds a fresh session's in-memory state.
export function createSessionState({
  mode,
  timerSeconds,
  cooldownSeconds,
  almostPoints,
  fullPoints,
  totalTracks,
}) {
  return {
    currentChallenger: null,
    challengers: new Map(),
    mode: mode || GAME_MODE.CLASSIC,
    excludedPlayers: new Set(),
    challengeTimerSeconds: timerSeconds ?? DEFAULT_CHALLENGE_TIMER_SECONDS,
    challengeCooldownSeconds:
      cooldownSeconds ?? DEFAULT_CHALLENGE_COOLDOWN_SECONDS,
    almostPoints: almostPoints ?? DEFAULT_ALMOST_POINTS,
    fullPoints: fullPoints ?? DEFAULT_FULL_POINTS,
    cooldowns: new Map(),
    challengeTimeoutHandle: null,
    currentTrack: null,
    // Playlist progress (see the trackReady handler), surfaced to players as
    // a "count/total" indicator.
    totalTracks: totalTracks ?? DEFAULT_TOTAL_TRACKS,
    playedCount: 0,
    // Real playback state, reported by whichever client actually drives the
    // Spotify/Apple Music player — see the playbackStateChanged handler. Not
    // inferred from trackReady/challenge state, which only says a track is
    // cued, not that it's actually being played.
    isPlaying: false,
    // everybodyPlays only: a correct answer was just broadcast to the whole
    // room (see applyScore) and the host hasn't cued the next track yet —
    // lets a reconnecting player know to show that same reveal screen
    // instead of the interactive challenge button.
    roundRevealed: false,
    // Who gave that answer: { uuid, name, score }, with the points it won.
    roundWinner: null,
    countdown: null,
    // everybodyPlays only: "Et c’était…", shown before the answer of a round
    // nobody found ({ seconds, endsAt }) — see revealWithoutWinner.
    suspense: null,
  };
}

// The host can change a game's settings until its first track is played.
export function updateSessionSettings(
  session,
  { timerSeconds, cooldownSeconds, almostPoints, fullPoints, totalTracks }
) {
  if (session.playedCount > 0) {
    return null;
  }

  session.challengeTimerSeconds = timerSeconds;
  session.challengeCooldownSeconds = cooldownSeconds;
  session.almostPoints = almostPoints;
  session.fullPoints = fullPoints;
  session.totalTracks = totalTracks;

  return {
    challengeTimerSeconds: timerSeconds,
    challengeCooldownSeconds: cooldownSeconds,
    almostPoints,
    fullPoints,
    totalTracks,
  };
}
