import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkConnection, createPool } from "./pool.js";
import { migrate } from "./migrate.js";

// A database of its own, never the development one. CI provides it; locally,
// the tests that need it are skipped when it isn't set.
const { TEST_DATABASE_URL } = process.env;

describe("createPool", () => {
  it("returns null when no database is configured", () => {
    assert.equal(createPool(""), null);
  });

  it("reports an unreachable database instead of throwing", async () => {
    const pool = createPool("postgres://nobody@127.0.0.1:1/none");

    assert.equal(await checkConnection(pool), false);

    await pool.end();
  });
});

describe(
  "migrations",
  { skip: !TEST_DATABASE_URL && "TEST_DATABASE_URL is not set" },
  () => {
    it("apply once and are recorded", async () => {
      const silent = { log: () => {} };

      await migrate(TEST_DATABASE_URL, silent);
      assert.deepEqual(await migrate(TEST_DATABASE_URL, silent), []);

      const pool = createPool(TEST_DATABASE_URL);
      const { rows } = await pool.query("SELECT name FROM pgmigrations");
      await pool.end();

      assert.ok(rows.some(({ name }) => name === "1795996800000_baseline"));
    });
  }
);
