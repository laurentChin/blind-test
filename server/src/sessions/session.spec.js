import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { createSessionState, updateSessionSettings } from "./session.js";

test("createSessionState applies the game-mode defaults", () => {
  const session = createSessionState({});

  assert.equal(session.mode, "classic");
  assert.equal(session.challengeTimerSeconds, 5);
  assert.equal(session.challengeCooldownSeconds, 2);
  assert.equal(session.almostPoints, 0.5);
  assert.equal(session.fullPoints, 1);
  assert.equal(session.totalTracks, 0);
  assert.equal(session.playedCount, 0);
  assert.equal(session.isPlaying, false);
  assert.equal(session.roundRevealed, false);
  assert.equal(session.roundWinner, null);
});

test("createSessionState honors explicit overrides", () => {
  const session = createSessionState({
    mode: "everybodyPlays",
    timerSeconds: 10,
    cooldownSeconds: 1,
    almostPoints: 0.25,
    fullPoints: 2,
    totalTracks: 15,
  });

  assert.equal(session.mode, "everybodyPlays");
  assert.equal(session.challengeTimerSeconds, 10);
  assert.equal(session.challengeCooldownSeconds, 1);
  assert.equal(session.almostPoints, 0.25);
  assert.equal(session.fullPoints, 2);
  assert.equal(session.totalTracks, 15);
});

describe("updateSessionSettings", () => {
  const settings = {
    timerSeconds: 8,
    cooldownSeconds: 3,
    almostPoints: 1,
    fullPoints: 2,
    totalTracks: 20,
  };

  test("changes a game not yet played", () => {
    const session = createSessionState({ mode: "everybodyPlays" });

    assert.equal(
      updateSessionSettings(session, settings).challengeTimerSeconds,
      8
    );
    assert.equal(session.totalTracks, 20);
  });

  test("leaves a game being played as it is", () => {
    const session = createSessionState({ mode: "everybodyPlays" });
    session.playedCount = 1;

    assert.equal(updateSessionSettings(session, settings), null);
    assert.equal(session.totalTracks === 20, false);
  });
});
