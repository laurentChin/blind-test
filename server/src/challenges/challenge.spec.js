import test from "node:test";
import assert from "node:assert/strict";
import { createSessionState } from "../sessions/session.js";
import {
  canChallenge,
  lockChallenge,
  releaseChallengeAfterTimeout,
  applyScore,
  markWrongAnswer,
  clearChallenge,
  startNewChallenge,
  startCountdown,
  countdownInProgress,
  isNobodyLeft,
  revealWithoutWinner,
  suspenseInProgress,
  SUSPENSE_SECONDS,
} from "./challenge.js";

// An everybodyPlays session with a track in play and these players.
function playingSession(...uuids) {
  const session = createSessionState({ mode: "everybodyPlays" });
  uuids.forEach(uuid =>
    session.challengers.set(uuid, { uuid, name: uuid, score: 0 })
  );
  session.currentTrack = { name: "Song", artists: "Artist" };
  return session;
}

test("canChallenge allows a first buzz-in", () => {
  const session = createSessionState({});
  assert.equal(canChallenge(session, "player-1"), true);
});

test("canChallenge rejects a player still under cooldown", () => {
  const session = createSessionState({});
  session.cooldowns.set("player-1", Date.now() + 10000);
  assert.equal(canChallenge(session, "player-1"), false);
});

test("canChallenge rejects an excluded player in everybodyPlays mode", () => {
  const session = createSessionState({ mode: "everybodyPlays" });
  session.excludedPlayers.add("player-1");
  assert.equal(canChallenge(session, "player-1"), false);
});

test("canChallenge rejects buzzing in over someone else's active challenge", () => {
  const session = createSessionState({});
  session.currentChallenger = "player-1";
  assert.equal(canChallenge(session, "player-2"), false);
});

test("canChallenge allows the current challenger to re-trigger their own lock", () => {
  const session = createSessionState({});
  session.currentChallenger = "player-1";
  assert.equal(canChallenge(session, "player-1"), true);
});

test("lockChallenge assigns the challenger", () => {
  const session = createSessionState({});
  lockChallenge(session, "player-1");
  assert.equal(session.currentChallenger, "player-1");
});

test("releaseChallengeAfterTimeout clears the lock and starts a cooldown in classic mode", () => {
  const session = createSessionState({ cooldownSeconds: 2 });
  session.currentChallenger = "player-1";

  releaseChallengeAfterTimeout(session, "player-1");

  assert.equal(session.currentChallenger, null);
  assert.ok(session.cooldowns.get("player-1") > Date.now());
});

test("releaseChallengeAfterTimeout keeps the lock and skips the cooldown in everybodyPlays mode", () => {
  const session = createSessionState({ mode: "everybodyPlays" });
  session.currentChallenger = "player-1";

  releaseChallengeAfterTimeout(session, "player-1");

  assert.equal(session.currentChallenger, "player-1");
  assert.equal(session.cooldowns.has("player-1"), false);
});

test("applyScore adds the score and releases the lock", () => {
  const session = createSessionState({});
  session.challengers.set("player-1", { uuid: "player-1", score: 1 });
  session.currentChallenger = "player-1";

  const challenger = applyScore(session, "player-1", 0.5);

  assert.equal(challenger.score, 1.5);
  assert.equal(session.currentChallenger, null);
});

test("applyScore flags the round as revealed in everybodyPlays mode", () => {
  const session = createSessionState({ mode: "everybodyPlays" });
  session.challengers.set("player-1", { uuid: "player-1", score: 0 });

  applyScore(session, "player-1", 1);

  assert.equal(session.roundRevealed, true);
});

test("applyScore keeps who won the round, and how many points, in everybodyPlays mode", () => {
  const session = createSessionState({ mode: "everybodyPlays" });
  session.challengers.set("player-1", {
    uuid: "player-1",
    name: "Marc",
    score: 3,
  });

  applyScore(session, "player-1", 2);

  assert.deepEqual(session.roundWinner, {
    uuid: "player-1",
    name: "Marc",
    score: 2,
  });
});

test("applyScore returns null for an unknown challenger", () => {
  const session = createSessionState({});
  assert.equal(applyScore(session, "ghost", 1), null);
});

test("markWrongAnswer excludes the player and releases the lock", () => {
  const session = createSessionState({});
  session.currentChallenger = "player-1";

  markWrongAnswer(session, "player-1");

  assert.equal(session.excludedPlayers.has("player-1"), true);
  assert.equal(session.currentChallenger, null);
});

test("clearChallenge releases the lock", () => {
  const session = createSessionState({});
  session.currentChallenger = "player-1";

  clearChallenge(session);

  assert.equal(session.currentChallenger, null);
});

test("startNewChallenge resets exclusions, the lock and the reveal", () => {
  const session = createSessionState({});
  session.currentChallenger = "player-1";
  session.excludedPlayers.add("player-1");
  session.roundRevealed = true;
  session.roundWinner = { uuid: "player-1", name: "Marc", score: 2 };

  startNewChallenge(session);

  assert.equal(session.currentChallenger, null);
  assert.equal(session.excludedPlayers.size, 0);
  assert.equal(session.roundRevealed, false);
  assert.equal(session.roundWinner, null);
});

test("startCountdown starts the round over and blocks buzzing until it ends", () => {
  const session = createSessionState({ mode: "everybodyPlays" });
  session.excludedPlayers.add("player-1");
  session.roundRevealed = true;

  startCountdown(session, { seconds: 3, kind: "next" });

  assert.equal(session.excludedPlayers.size, 0);
  assert.equal(session.roundRevealed, false);
  assert.equal(canChallenge(session, "player-1"), false);
  assert.equal(countdownInProgress(session).kind, "next");

  session.countdown.endsAt = Date.now() - 1;

  assert.equal(countdownInProgress(session), null);
  assert.equal(canChallenge(session, "player-1"), true);
});

test("isNobodyLeft once every player has answered wrong, alone or several", () => {
  const alone = playingSession("p1");
  assert.equal(isNobodyLeft(alone), false);
  markWrongAnswer(alone, "p1");
  assert.equal(isNobodyLeft(alone), true);

  const several = playingSession("p1", "p2");
  markWrongAnswer(several, "p1");
  assert.equal(isNobodyLeft(several), false);
  markWrongAnswer(several, "p2");
  assert.equal(isNobodyLeft(several), true);
});

test("isNobodyLeft is never true in classic mode, before a track or once revealed", () => {
  const classic = createSessionState({});
  classic.challengers.set("p1", { uuid: "p1" });
  classic.currentTrack = {};
  classic.excludedPlayers.add("p1");
  assert.equal(isNobodyLeft(classic), false);

  const noTrack = playingSession("p1");
  noTrack.currentTrack = null;
  markWrongAnswer(noTrack, "p1");
  assert.equal(isNobodyLeft(noTrack), false);

  const revealed = playingSession("p1");
  markWrongAnswer(revealed, "p1");
  revealWithoutWinner(revealed);
  assert.equal(isNobodyLeft(revealed), false);
});

test("revealWithoutWinner ends the round with no winner and no score", () => {
  const session = playingSession("p1", "p2");
  session.currentChallenger = "p1";

  assert.equal(revealWithoutWinner(session), true);

  assert.equal(session.roundRevealed, true);
  assert.equal(session.roundWinner, null);
  assert.equal(session.currentChallenger, null);
  assert.equal(session.challengers.get("p1").score, 0);
  assert.equal(canChallenge(session, "p2"), false);
});

test("revealWithoutWinner reveals only once, and not during a countdown", () => {
  const session = playingSession("p1");
  assert.equal(revealWithoutWinner(session), true);
  assert.equal(revealWithoutWinner(session), false);

  const counting = playingSession("p1");
  counting.countdown = { kind: "next", seconds: 3, endsAt: Date.now() + 3000 };
  assert.equal(revealWithoutWinner(counting), false);
});

test("suspenseInProgress tells a reconnecting client what is left of it", () => {
  const session = playingSession("p1");
  assert.equal(suspenseInProgress(session), null);

  revealWithoutWinner(session);
  const suspense = suspenseInProgress(session);
  assert.equal(suspense.seconds, SUSPENSE_SECONDS);
  assert.ok(suspense.elapsed >= 0 && suspense.elapsed < 1);

  session.suspense.endsAt = Date.now() - 1;
  assert.equal(suspenseInProgress(session), null);
});

test("startNewChallenge lets everyone buzz again after a round nobody found", () => {
  const session = playingSession("p1");
  markWrongAnswer(session, "p1");
  revealWithoutWinner(session);

  startNewChallenge(session);

  assert.equal(session.roundRevealed, false);
  assert.equal(session.suspense, null);
  assert.equal(canChallenge(session, "p1"), true);
});
