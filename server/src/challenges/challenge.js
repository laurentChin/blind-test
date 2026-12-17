import { GAME_MODE } from "../constants.js";

// Someone else already holds the lock — without this, a client whose local
// state is out of sync with the server (e.g. it reconnected before catching
// up on the current round) could steal an in-progress challenge from under
// the player who's actually answering.
export function canChallenge(session, playerUuid) {
  if (countdownInProgress(session)) return false;

  const cooldownUntil = session.cooldowns.get(playerUuid);
  if (cooldownUntil && cooldownUntil > Date.now()) return false;

  if (
    session.mode === GAME_MODE.EVERYBODY_PLAYS &&
    session.excludedPlayers.has(playerUuid)
  ) {
    return false;
  }

  // The answer is on every screen: the round is over.
  if (session.mode === GAME_MODE.EVERYBODY_PLAYS && session.roundRevealed) {
    return false;
  }

  if (session.currentChallenger && session.currentChallenger !== playerUuid) {
    return false;
  }

  return true;
}

export function lockChallenge(session, playerUuid) {
  session.currentChallenger = playerUuid;
}

// Classic mode only: the timer running out there means the challenger failed
// to answer, and the cooldown rate-limits re-buzzing. In everybodyPlays, the
// timer running out is the normal trigger for the auto-revealed answer
// screen — not a failure — so no cooldown should outlive the round and block
// this player's next, genuinely new, buzz-in once the track changes.
// currentChallenger is left set too: this player still owns the round until
// they self-score (see applyScore / markWrongAnswer below), which is what
// lets a mid-reveal refresh restore the right screen instead of a fresh,
// unlocked one.
export function releaseChallengeAfterTimeout(session, playerUuid) {
  if (session.mode !== GAME_MODE.EVERYBODY_PLAYS) {
    session.currentChallenger = null;
    session.cooldowns.set(
      playerUuid,
      Date.now() + session.challengeCooldownSeconds * 1000
    );
  }
}

// Classic mode's master scores while the challenge is still locked, so
// session.currentChallenger is still valid there and challengerUuid may be
// omitted by the caller. everybodyPlays scores after its own timer already
// expired, and a player could in theory have reconnected in between —
// relying on session.currentChallenger there would trust a value the client
// can't fully vouch for, so callers identify the challenger explicitly
// instead.
export function applyScore(session, challengerUuid, score) {
  const challenger = session.challengers.get(challengerUuid);
  if (!challenger) return null;

  session.currentChallenger = null;
  if (session.mode === GAME_MODE.EVERYBODY_PLAYS) {
    session.roundRevealed = true;
    session.roundWinner = {
      uuid: challengerUuid,
      name: challenger.name,
      score: parseFloat(score),
    };
  }
  challenger.score = parseFloat(challenger.score) + parseFloat(score);

  return challenger;
}

// A player self-reports a wrong answer: unlike applyScore, this never
// advances the track — everyone else still gets a shot at the same song.
// Only relevant to "everybodyPlays" sessions, where there's no game master to
// judge the answer instead.
export function markWrongAnswer(session, playerUuid) {
  session.excludedPlayers.add(playerUuid);
  session.currentChallenger = null;
}

export function clearChallenge(session) {
  session.currentChallenger = null;
}

// The countdown shown before a track: at the start of the game and between two
// tracks. The round starts over at once, and nobody can buzz until it is over.
export function startCountdown(session, { seconds, kind }) {
  startNewChallenge(session);
  session.countdown = { kind, seconds, endsAt: Date.now() + seconds * 1000 };
}

// What is left of the countdown, if any, for a client joining in the middle.
export function countdownInProgress(session) {
  const { countdown } = session;
  const left = countdown ? (countdown.endsAt - Date.now()) / 1000 : 0;

  return left > 0
    ? {
        kind: countdown.kind,
        seconds: countdown.seconds,
        elapsed: countdown.seconds - left,
      }
    : null;
}

export function startNewChallenge(session) {
  session.excludedPlayers.clear();
  session.currentChallenger = null;
  session.roundRevealed = false;
  session.roundWinner = null;
  session.suspense = null;
}

// "Et c’était…": how long every screen waits before the answer of a round
// nobody found.
export const SUSPENSE_SECONDS = 2;

// everybodyPlays only: a track is in play, and every player still in the game
// has answered it wrong. Nobody is left to find it.
export function isNobodyLeft(session) {
  if (session.mode !== GAME_MODE.EVERYBODY_PLAYS) return false;
  if (!session.currentTrack || session.roundRevealed) return false;
  if (countdownInProgress(session) || session.challengers.size === 0) {
    return false;
  }

  return Array.from(session.challengers.keys()).every(uuid =>
    session.excludedPlayers.has(uuid)
  );
}

// everybodyPlays only: the round ends with nobody having found the track — all
// answered wrong, the host skipped it, or it ran to its end. Nobody scores and
// nobody can buzz any more; every screen shows "Et c’était…", then the answer.
// Returns false when there is no round to end: no track yet, the answer
// already shown, or a countdown running.
export function revealWithoutWinner(session) {
  if (session.mode !== GAME_MODE.EVERYBODY_PLAYS) return false;
  if (!session.currentTrack || session.roundRevealed) return false;
  if (countdownInProgress(session)) return false;

  session.currentChallenger = null;
  session.roundRevealed = true;
  session.roundWinner = null;
  session.suspense = {
    seconds: SUSPENSE_SECONDS,
    endsAt: Date.now() + SUSPENSE_SECONDS * 1000,
  };

  return true;
}

// What is left of "Et c’était…", if any, for a client joining in the middle.
export function suspenseInProgress(session) {
  const { suspense } = session;
  const left = suspense ? (suspense.endsAt - Date.now()) / 1000 : 0;

  return left > 0
    ? { seconds: suspense.seconds, elapsed: suspense.seconds - left }
    : null;
}
