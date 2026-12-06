import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { search, splitPerformers } from "./itunes.js";

const song = overrides => ({
  kind: "song",
  trackName: "Get Lucky",
  artistName: "Daft Punk, Pharrell Williams & Nile Rodgers",
  collectionName: "Random Access Memories",
  releaseDate: "2013-04-19T07:00:00Z",
  artworkUrl100: "https://is1-ssl.mzstatic.com/a/b.jpg/100x100bb.jpg",
  ...overrides,
});

const answering = (results, status = 200) => {
  const calls = [];
  const fetch = async url => {
    calls.push(url);
    return new Response(JSON.stringify({ results }), { status });
  };

  return { fetch, calls };
};

describe("splitPerformers", () => {
  it("keeps a lone name, with or without an ampersand", () => {
    assert.deepEqual(splitPerformers("Daft Punk"), ["Daft Punk"]);
    assert.deepEqual(splitPerformers("Simon & Garfunkel"), [
      "Simon & Garfunkel",
    ]);
  });

  it("splits a list of performers", () => {
    assert.deepEqual(
      splitPerformers("Daft Punk, Pharrell Williams & Nile Rodgers"),
      ["Daft Punk", "Pharrell Williams", "Nile Rodgers"]
    );
  });
});

describe("search", () => {
  it("returns songs with their performers, year and a thumbnail", async () => {
    const { fetch, calls } = answering([song(), { kind: "music-video" }]);

    assert.deepEqual(await search("get lucky", { fetch }), [
      {
        title: "Get Lucky",
        performers: ["Daft Punk", "Pharrell Williams", "Nile Rodgers"],
        year: 2013,
        album: "Random Access Memories",
        artwork: "https://is1-ssl.mzstatic.com/a/b.jpg/120x120bb.jpg",
      },
    ]);
    assert.equal(calls[0].searchParams.get("term"), "get lucky");
    assert.equal(calls[0].searchParams.get("entity"), "song");
  });

  it("drops the same song found on another album", async () => {
    const { fetch } = answering([
      song(),
      song({ collectionName: "Hits 2013" }),
      song({ releaseDate: "2023-05-12T07:00:00Z" }),
    ]);

    assert.equal((await search("get lucky", { fetch })).length, 2);
  });

  it("fails on an error from iTunes", async () => {
    const { fetch } = answering([], 503);

    await assert.rejects(search("x", { fetch }), /503/);
  });
});
