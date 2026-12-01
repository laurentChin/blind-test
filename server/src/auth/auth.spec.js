import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { getMigrations } from "better-auth/db/migration";
import { createPool } from "../db/pool.js";
import { migrate } from "../db/migrate.js";
import { createAuth } from "./auth.js";
import { listUsers, promoteUser } from "./users.js";

const { TEST_DATABASE_URL } = process.env;
const BASE_URL = "http://localhost:5001";
const APP_URL = "https://localhost:3001";

describe("promoteUser", () => {
  it("refuses anything but a UUID before querying", async () => {
    await assert.rejects(promoteUser(null, "1; DROP"), /Not a user UUID/);
    await assert.rejects(promoteUser(null, undefined), /Not a user UUID/);
  });
});

describe(
  "authentication",
  { skip: !TEST_DATABASE_URL && "TEST_DATABASE_URL is not set" },
  () => {
    const email = `player-${Date.now()}@example.test`;
    let pool;
    let auth;
    let link;
    let cookie;

    const call = (path, init = {}) =>
      auth.handler(
        new Request(new URL(path, BASE_URL), {
          ...init,
          headers: {
            "content-type": "application/json",
            origin: APP_URL,
            ...(cookie ? { cookie } : {}),
          },
        })
      );

    before(async () => {
      await migrate(TEST_DATABASE_URL, { log: () => {} });
      pool = createPool(TEST_DATABASE_URL);
      auth = createAuth({
        database: pool,
        secret: "test-secret-test-secret-test-secret-1234",
        baseURL: BASE_URL,
        appURL: APP_URL,
        sendMagicLink: async ({ url }) => {
          link = url;
        },
      });
    });

    after(() => pool.end());

    it("has a schema matching what Better Auth expects", async () => {
      const { toBeCreated, toBeAdded, toBeAddedIndexes } = await getMigrations(
        auth.options
      );

      assert.deepEqual(
        { toBeCreated, toBeAdded, toBeAddedIndexes },
        { toBeCreated: [], toBeAdded: [], toBeAddedIndexes: [] }
      );
    });

    it("creates a regular account with a UUID from an e-mail link", async () => {
      await call("/api/auth/sign-in/magic-link", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      const response = await call(link);
      cookie = response.headers
        .getSetCookie()
        .map(value => value.split(";")[0])
        .join("; ");

      const user = (await listUsers(pool)).find(row => row.email === email);

      assert.equal(user.role, "regular");
      assert.match(user.id, /^[0-9a-f-]{36}$/);
    });

    it("stops sending links to an address asking too often", async () => {
      const ask = ip =>
        auth.handler(
          new Request(new URL("/api/auth/sign-in/magic-link", BASE_URL), {
            method: "POST",
            headers: {
              "content-type": "application/json",
              origin: APP_URL,
              "x-real-ip": ip,
            },
            body: JSON.stringify({ email: "someone@example.test" }),
          })
        );

      for (let attempt = 0; attempt < 5; attempt++) {
        assert.equal((await ask("203.0.113.1")).status, 200);
      }

      assert.equal((await ask("203.0.113.1")).status, 429);
      assert.equal((await ask("203.0.113.2")).status, 200);
    });

    it("offers to add a passkey to the signed-in account", async () => {
      const response = await call(
        "/api/auth/passkey/generate-register-options"
      );

      assert.equal(response.status, 200);
      assert.equal((await response.json()).rp.id, "localhost");
    });

    it("lets only an administrator list the users", async () => {
      assert.equal((await call("/api/auth/admin/list-users")).status, 403);

      const user = (await listUsers(pool)).find(row => row.email === email);
      await promoteUser(pool, user.id);

      assert.equal((await call("/api/auth/admin/list-users")).status, 200);
    });

    it("lets only an administrator promote", async () => {
      const user = (await listUsers(pool)).find(row => row.email === email);
      const promote = () =>
        call("/api/auth/admin/set-role", {
          method: "POST",
          body: JSON.stringify({ userId: user.id, role: "administrator" }),
        });

      assert.equal((await promote()).status, 200);

      await pool.query(`UPDATE "user" SET role = 'regular' WHERE id = $1`, [
        user.id,
      ]);
      assert.equal((await promote()).status, 403);
    });

    it("starts a sign-in with Apple when it is configured", async () => {
      const withApple = createAuth({
        database: pool,
        secret: "test-secret-test-secret-test-secret-1234",
        baseURL: BASE_URL,
        appURL: APP_URL,
        apple: { clientId: "fr.example.signin", clientSecret: "secret" },
        sendMagicLink: async () => {},
      });
      const response = await withApple.handler(
        new Request(new URL("/api/auth/sign-in/social", BASE_URL), {
          method: "POST",
          headers: { "content-type": "application/json", origin: APP_URL },
          body: JSON.stringify({ provider: "apple", callbackURL: APP_URL }),
        })
      );
      const { url } = await response.json();

      assert.equal(response.status, 200);
      assert.equal(new URL(url).origin, "https://appleid.apple.com");
      assert.equal(new URL(url).searchParams.get("response_mode"), "form_post");
    });
  }
);
