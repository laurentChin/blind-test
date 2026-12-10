import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "http";
import { toNodeHandler } from "better-auth/node";
import { createPool } from "../db/pool.js";
import { migrate } from "../db/migrate.js";
import { createAuth } from "../auth/auth.js";
import { listUsers, promoteUser } from "../auth/users.js";
import { createHttpRequestListener } from "../httpRouter.js";
import { createBackstageApi } from "./api.js";
import { createThemesApi } from "./publicApi.js";

const { TEST_DATABASE_URL } = process.env;
const APP_URL = "https://localhost:3001";

describe(
  "backstage themes API",
  { skip: !TEST_DATABASE_URL && "TEST_DATABASE_URL is not set" },
  () => {
    const searches = [];
    let pool;
    let server;
    let baseURL;
    let link;

    const signIn = async email => {
      await fetch(new URL("/api/auth/sign-in/magic-link", baseURL), {
        method: "POST",
        headers: { "content-type": "application/json", origin: APP_URL },
        body: JSON.stringify({ email }),
      });
      const response = await fetch(link, { redirect: "manual" });

      return response.headers
        .getSetCookie()
        .map(value => value.split(";")[0])
        .join("; ");
    };

    const api = (cookie, path, { method = "GET", body } = {}) =>
      fetch(new URL(`/api/backstage/${path}`, baseURL), {
        method,
        headers: {
          cookie,
          ...(body && { "content-type": "application/json" }),
        },
        body: body && JSON.stringify(body),
      });

    let admin;
    let regular;

    before(async () => {
      await migrate(TEST_DATABASE_URL, { log: () => {} });
      pool = createPool(TEST_DATABASE_URL);
      server = createServer();
      await new Promise(resolve => server.listen(0, resolve));
      baseURL = `http://localhost:${server.address().port}`;

      const auth = createAuth({
        database: pool,
        secret: "test-secret-test-secret-test-secret-1234",
        baseURL,
        appURL: APP_URL,
        sendMagicLink: async ({ url }) => {
          link = url;
        },
      });
      const search = async term => {
        searches.push(term);
        return [{ title: "Get Lucky", performers: ["Daft Punk"], year: 2013 }];
      };
      server.on(
        "request",
        createHttpRequestListener(
          toNodeHandler(auth),
          createBackstageApi({ auth, pool, search }),
          createThemesApi({ pool })
        )
      );

      const stamp = Date.now();
      admin = await signIn(`admin-${stamp}@example.test`);
      regular = await signIn(`regular-${stamp}@example.test`);
      const { id } = (await listUsers(pool)).find(
        ({ email }) => email === `admin-${stamp}@example.test`
      );
      await promoteUser(pool, id);
    });

    after(async () => {
      server.close();
      await pool.end();
    });

    it("turns away anyone but an administrator", async () => {
      assert.equal((await api("", "themes")).status, 401);
      assert.equal((await api(regular, "themes")).status, 403);
      assert.equal((await api(admin, "themes")).status, 200);
    });

    it("shows themes to anyone, without their author", async () => {
      const create = body =>
        api(admin, "themes", { method: "POST", body }).then(r => r.json());
      const open = await create({ name: "Public", highlighted: true });
      const empty = await create({ name: "Empty and locked", locked: true });

      const list = await (await fetch(new URL("/themes", baseURL))).json();
      const listed = list.find(({ id }) => id === open.id);

      assert.deepEqual(listed, {
        id: open.id,
        name: "Public",
        illustration: null,
        locked: false,
        highlighted: true,
      });
      assert.ok(!list.some(({ id }) => id === empty.id));

      const detail = await fetch(new URL(`/themes/${open.id}`, baseURL));
      const body = await detail.json();

      assert.deepEqual(body.tracks, []);
      assert.equal(body.authorEmail, undefined);

      const patched = await api(admin, `themes/${open.id}`, {
        method: "PATCH",
        body: { locked: true },
      }).then(r => r.json());

      assert.equal(patched.locked, true);
      assert.equal(patched.highlighted, true);

      const invalid = await api(admin, `themes/${open.id}`, {
        method: "PATCH",
        body: { locked: "yes" },
      });

      assert.equal(invalid.status, 400);

      for (const { id } of [open, empty]) {
        await api(admin, `themes/${id}`, { method: "DELETE" });
      }
    });

    it("creates, renames and deletes a theme", async () => {
      const created = await api(admin, "themes", {
        method: "POST",
        body: { name: "  Disco  ", illustration: "disco" },
      });
      const theme = await created.json();

      assert.equal(created.status, 201);
      assert.equal(theme.name, "Disco");
      assert.match(theme.authorEmail, /^admin-/);
      assert.deepEqual(theme.tracks, []);

      const renamed = await api(admin, `themes/${theme.id}`, {
        method: "PATCH",
        body: { name: "Disco fever" },
      });
      const updated = await renamed.json();

      assert.equal(updated.name, "Disco fever");
      assert.equal(updated.illustration, "disco");
      assert.ok(new Date(updated.updatedAt) >= new Date(theme.updatedAt));

      const deleted = await api(admin, `themes/${theme.id}`, {
        method: "DELETE",
      });

      assert.equal(deleted.status, 204);
      assert.equal((await api(admin, `themes/${theme.id}`)).status, 404);
    });

    it("refuses an invalid theme", async () => {
      const blank = await api(admin, "themes", {
        method: "POST",
        body: { name: " " },
      });
      const notAnId = await api(admin, "themes", {
        method: "POST",
        body: { name: "A", illustration: "https://example.test/a.jpg" },
      });

      assert.equal(blank.status, 400);
      assert.equal(notAnId.status, 400);
    });

    it("shares a track between themes and drops it with the last one", async () => {
      const make = async name =>
        (await api(admin, "themes", { method: "POST", body: { name } })).json();
      const [first, second] = [await make("80s"), await make("Pop")];
      const track = {
        title: `Song ${Date.now()}`,
        performers: ["Someone", "Someone else"],
        year: 1984,
      };

      const added = await (
        await api(admin, `themes/${first.id}/tracks`, {
          method: "POST",
          body: track,
        })
      ).json();
      const again = await (
        await api(admin, `themes/${second.id}/tracks`, {
          method: "POST",
          body: track,
        })
      ).json();

      assert.equal(again.id, added.id);
      assert.deepEqual(
        (await (await api(admin, `themes/${first.id}`)).json()).tracks,
        [{ id: added.id, ...track, audioIds: {} }]
      );

      await api(admin, `themes/${first.id}/tracks/${added.id}`, {
        method: "DELETE",
      });
      await api(admin, `themes/${second.id}`, { method: "DELETE" });

      const { rows } = await pool.query("SELECT 1 FROM track WHERE id = $1", [
        added.id,
      ]);
      assert.equal(rows.length, 0);

      await api(admin, `themes/${first.id}`, { method: "DELETE" });
    });

    it("renames a track and saves its validated audio", async () => {
      const theme = await (
        await api(admin, "themes", {
          method: "POST",
          body: { name: "Audio" },
        })
      ).json();
      const add = async title =>
        (
          await api(admin, `themes/${theme.id}/tracks`, {
            method: "POST",
            body: { title, performers: ["Chic"], year: 1978 },
          })
        ).json();
      const track = await add("Le Freak (remaster)");
      await add("Good Times");
      const patch = body =>
        api(admin, `themes/${theme.id}/tracks/${track.id}`, {
          method: "PATCH",
          body,
        });

      assert.deepEqual(track.audioIds, {});
      await patch({ audioIds: { spotify: "abc123" } });
      const updated = await (
        await patch({ title: "Le Freak", audioIds: { appleMusic: "42" } })
      ).json();

      assert.equal(updated.title, "Le Freak");
      assert.deepEqual(updated.audioIds, {
        spotify: "abc123",
        appleMusic: "42",
      });
      const cleared = await (
        await patch({ audioIds: { spotify: null } })
      ).json();
      assert.deepEqual(cleared.audioIds, { appleMusic: "42" });

      assert.equal((await patch({ title: "Good Times" })).status, 409);
      assert.equal((await patch({ performers: [] })).status, 400);
      assert.equal((await patch({ audioIds: { deezer: "1" } })).status, 400);
      await api(admin, `themes/${theme.id}`, { method: "DELETE" });
    });

    it("refuses a track without performers or year", async () => {
      const { id } = await (
        await api(admin, "themes", { method: "POST", body: { name: "X" } })
      ).json();
      const response = await api(admin, `themes/${id}/tracks`, {
        method: "POST",
        body: { title: "A", performers: [], year: "1984" },
      });

      assert.equal(response.status, 400);
      await api(admin, `themes/${id}`, { method: "DELETE" });
    });

    it("searches the music catalog", async () => {
      const response = await api(admin, "music-search?q=get%20lucky");

      assert.equal(response.status, 200);
      assert.equal((await response.json())[0].title, "Get Lucky");
      assert.deepEqual(searches, ["get lucky"]);
    });
  }
);
