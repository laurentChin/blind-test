import test from "node:test";
import assert from "node:assert/strict";
import { createSessionState } from "../sessions/session.js";
import { registerChallengeHandlers } from "./challengeHandlers.js";

// The handlers of one socket, and every event sent to the room, in order.
function connect(session) {
  const handlers = {};
  const sent = [];
  const socket = { on: (event, handler) => (handlers[event] = handler) };
  const io = { to: () => ({ emit: (event, payload) => sent.push([event, payload]) }) };
  registerChallengeHandlers(io, socket, new Map([["session", session]]), false);

  return { handlers, sent };
}

function playingSession(...uuids) {
  const session = createSessionState({ mode: "everybodyPlays" });
  uuids.forEach(uuid =>
    session.challengers.set(uuid, { uuid, name: uuid, score: 0 })
  );
  session.currentTrack = { name: "Song", artists: "Artist" };
  session.currentChallenger = uuids[0];
  return session;
}

test("markWrongAnswer tells the room the answer was wrong, before the music comes back", () => {
  const { handlers, sent } = connect(playingSession("player-1", "player-2"));

  handlers.markWrongAnswer({ sessionUuid: "session", playerUuid: "player-1" });

  assert.deepEqual(
    sent.map(([event]) => event),
    ["wrongAnswer", "challengerRelease"]
  );
  assert.equal(sent[0][1], "player-1");
});

test("markWrongAnswer tells the room the answer was wrong, before the answer when nobody is left", () => {
  const { handlers, sent } = connect(playingSession("player-1"));

  handlers.markWrongAnswer({ sessionUuid: "session", playerUuid: "player-1" });

  assert.deepEqual(
    sent.map(([event]) => event),
    ["wrongAnswer", "noWinnerReveal"]
  );
});

test("an answer that scores is not a wrong one", () => {
  const { handlers, sent } = connect(playingSession("player-1", "player-2"));

  handlers.setScore({ sessionUuid: "session", playerUuid: "player-1", score: 0.5 });

  assert.ok(!sent.some(([event]) => event === "wrongAnswer"));
});
