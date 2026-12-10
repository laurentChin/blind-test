import { fromNodeHeaders } from "better-auth/node";
import { ROLE } from "../auth/roles.js";
import * as logger from "../logger.js";
import { search as searchItunes } from "../musicSearch/itunes.js";
import {
  addTrack,
  createTheme,
  deleteTheme,
  getTheme,
  listThemes,
  removeTrack,
  updateTheme,
  updateTrack,
} from "./themes.js";

export const API_PREFIX = "/api/backstage/";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const MAX_BODY_BYTES = 16 * 1024;
const MAX_TEXT_LENGTH = 200;

// What a handler answers with when it isn't a plain 200 with a JSON body.
class Reply {
  constructor(status, body) {
    this.status = status;
    this.body = body;
  }
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const routes = [
  ["GET", "themes", ({ pool }) => listThemes(pool)],
  [
    "POST",
    "themes",
    async ({ pool, user, body }) => {
      const theme = await createTheme(pool, {
        name: requireText(body.name, "name"),
        illustration: optionalIllustration(body.illustration),
        authorId: user.id,
        locked: optionalFlag(body.locked, "locked"),
        highlighted: optionalFlag(body.highlighted, "highlighted"),
      });

      return new Reply(201, theme);
    },
  ],
  [
    "GET",
    `themes/(${UUID})`,
    ({ pool, params }) => found(getTheme(pool, params[0])),
  ],
  [
    "PATCH",
    `themes/(${UUID})`,
    ({ pool, params, body }) =>
      found(
        updateTheme(pool, params[0], {
          name:
            body.name === undefined
              ? undefined
              : requireText(body.name, "name"),
          illustration:
            body.illustration === undefined
              ? undefined
              : optionalIllustration(body.illustration),
          locked: optionalFlag(body.locked, "locked"),
          highlighted: optionalFlag(body.highlighted, "highlighted"),
        })
      ),
  ],
  [
    "DELETE",
    `themes/(${UUID})`,
    async ({ pool, params }) => {
      await found(deleteTheme(pool, params[0]));
      return new Reply(204);
    },
  ],
  [
    "POST",
    `themes/(${UUID})/tracks`,
    async ({ pool, params, body }) =>
      new Reply(201, await found(addTrack(pool, params[0], parseTrack(body)))),
  ],
  [
    "PATCH",
    `themes/(${UUID})/tracks/(${UUID})`,
    async ({ pool, params, body }) => {
      const track = await updateTrack(
        pool,
        params[0],
        params[1],
        parseTrackChanges(body)
      );

      if (track === false) {
        throw new HttpError(409, "Another track already has this title");
      }

      return found(track);
    },
  ],
  [
    "DELETE",
    `themes/(${UUID})/tracks/(${UUID})`,
    async ({ pool, params }) => {
      await found(removeTrack(pool, params[0], params[1]));
      return new Reply(204);
    },
  ],
  [
    "GET",
    "music-search",
    ({ query, search }) => search(requireText(query.get("q"), "q")),
  ],
].map(([method, path, handler]) => [
  method,
  new RegExp(`^${API_PREFIX}${path}$`, "i"),
  handler,
]);

// The themes API of the backstage, for administrators only. It shares the
// session cookie of /api/auth, so it is served from the client's origin too.
export function createBackstageApi({ auth, pool, search = searchItunes }) {
  return async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const route = routes.find(
        ([method, pattern]) =>
          method === req.method && pattern.test(url.pathname)
      );

      if (!route) {
        throw new HttpError(404, "Not found");
      }

      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      if (!session) {
        throw new HttpError(401, "Sign in first");
      }

      if (session.user.role !== ROLE.ADMINISTRATOR) {
        throw new HttpError(403, "Reserved for administrators");
      }

      const [, pattern, handler] = route;
      const result = await handler({
        pool,
        search,
        user: session.user,
        params: url.pathname
          .match(pattern)
          .slice(1)
          .map(p => p.toLowerCase()),
        query: url.searchParams,
        body: ["POST", "PATCH"].includes(req.method)
          ? await readJsonBody(req)
          : {},
      });
      const reply = result instanceof Reply ? result : new Reply(200, result);

      send(res, reply.status, reply.body);
    } catch (err) {
      if (err instanceof HttpError) {
        send(res, err.status, { error: err.message });
        return;
      }

      logger.error(`backstage ${req.method} ${req.url} failed: ${err.message}`);
      send(res, 500, { error: "Something went wrong" });
    }
  };
}

function send(res, status, payload) {
  if (payload === undefined) {
    res.writeHead(status);
    res.end();
    return;
  }

  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
}

async function found(promise) {
  const value = await promise;

  if (value === null || value === false) {
    throw new HttpError(404, "Not found");
  }

  return value;
}

function requireText(value, field) {
  const text = typeof value === "string" ? value.trim() : "";

  if (!text || text.length > MAX_TEXT_LENGTH) {
    throw new HttpError(
      400,
      `${field} must be between 1 and ${MAX_TEXT_LENGTH} characters`
    );
  }

  return text;
}

// One of the client's design-system illustrations (ImageTheme's theme ids,
// such as "disco" or "eightiesNineties"): the list belongs to the client, so
// only the shape of the id is checked here.
const ILLUSTRATION_ID = /^[a-zA-Z][a-zA-Z0-9]{0,63}$/;

function optionalIllustration(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value === "string" && ILLUSTRATION_ID.test(value)) {
    return value;
  }

  throw new HttpError(400, "illustration must be an illustration id");
}

function optionalFlag(value, field) {
  if (value === undefined || typeof value === "boolean") {
    return value;
  }

  throw new HttpError(400, `${field} must be true or false`);
}

// The music providers a validated audio can be saved for.
const AUDIO_PROVIDERS = ["spotify", "appleMusic"];
const AUDIO_ID = /^[A-Za-z0-9.]{1,64}$/;

function optionalAudioIds(value) {
  if (value === undefined) {
    return undefined;
  }

  const isValid =
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([provider, id]) =>
        AUDIO_PROVIDERS.includes(provider) &&
        (id === null || (typeof id === "string" && AUDIO_ID.test(id)))
    );

  if (!isValid) {
    throw new HttpError(
      400,
      "audioIds must map a music provider to a track id"
    );
  }

  return value;
}

function parsePerformers(value) {
  const performers = Array.isArray(value)
    ? value.map(name => requireText(name, "performers"))
    : [];

  if (performers.length === 0) {
    throw new HttpError(400, "performers must list at least one name");
  }

  return performers;
}

function parseTrackChanges(body) {
  return {
    title:
      body.title === undefined ? undefined : requireText(body.title, "title"),
    performers:
      body.performers === undefined
        ? undefined
        : parsePerformers(body.performers),
    audioIds: optionalAudioIds(body.audioIds),
  };
}

function parseTrack(body) {
  const performers = parsePerformers(body.performers);
  const year = body.year;

  if (!Number.isInteger(year) || year < 1000 || year > 9999) {
    throw new HttpError(400, "year must be a four-digit year");
  }

  return { title: requireText(body.title, "title"), performers, year };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";

    req.on("data", chunk => {
      data += chunk;

      if (data.length > MAX_BODY_BYTES) {
        reject(new HttpError(413, "Request too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        const body = data ? JSON.parse(data) : {};
        resolve(body && typeof body === "object" ? body : {});
      } catch {
        reject(new HttpError(400, "Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}
