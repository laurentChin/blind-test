import test from "node:test";
import assert from "node:assert/strict";
import { createSessionState } from "../sessions/session.js";
import {
  resolvePlayerUuid,
  registerChallenger,
  removeChallenger,
  resolveJoinedPlayerAvatar,
  takenAvatars,
} from "./players.js";

const alice = { name: "Alice", avatar: "losange-rose" };

test("resolvePlayerUuid reuses the team's uuid when the player is rejoining", () => {
  assert.equal(resolvePlayerUuid({ teamUuid: "team-1" }), "team-1");
});

test("resolvePlayerUuid generates a fresh uuid for a brand-new player", () => {
  const uuid = resolvePlayerUuid({ teamUuid: "" });
  assert.match(uuid, /^[0-9a-f-]{36}$/);
});

test("registerChallenger claims the avatar and adds the challenger", () => {
  const session = createSessionState({});

  const challenger = registerChallenger(session, "player-1", alice);

  assert.equal(challenger.name, "Alice");
  assert.equal(challenger.score, 0);
  assert.deepEqual(takenAvatars(session), ["losange-rose"]);
  assert.equal(session.challengers.get("player-1"), challenger);
});

test("registerChallenger rejects an avatar that's already taken", () => {
  const session = createSessionState({});
  registerChallenger(session, "player-1", alice);

  const challenger = registerChallenger(session, "player-2", {
    name: "Bob",
    avatar: "losange-rose",
  });

  assert.equal(challenger, null);
  assert.equal(session.challengers.size, 1);
});

test("registerChallenger rejects a missing or malformed avatar", () => {
  const session = createSessionState({});

  for (const avatar of [undefined, "", "../x", "<img>"]) {
    assert.equal(
      registerChallenger(session, "player-1", { name: "Bob", avatar }),
      null
    );
  }
});

test("removeChallenger frees the player's avatar", () => {
  const session = createSessionState({});
  registerChallenger(session, "player-1", alice);

  const removed = removeChallenger(session, "player-1");

  assert.equal(removed.name, "Alice");
  assert.equal(session.challengers.has("player-1"), false);
  assert.deepEqual(takenAvatars(session), []);
});

test("removeChallenger is a no-op for an unknown player", () => {
  const session = createSessionState({});
  assert.equal(removeChallenger(session, "ghost"), null);
});

test("resolveJoinedPlayerAvatar returns the teammate's avatar for a team join", () => {
  const session = createSessionState({});
  registerChallenger(session, "team-1", alice);

  assert.equal(
    resolveJoinedPlayerAvatar(session, { teamUuid: "team-1" }),
    "losange-rose"
  );
});

test("resolveJoinedPlayerAvatar falls back to the player's own avatar", () => {
  const session = createSessionState({});

  assert.equal(
    resolveJoinedPlayerAvatar(session, { teamUuid: "", avatar: "lotus-rose" }),
    "lotus-rose"
  );
});
