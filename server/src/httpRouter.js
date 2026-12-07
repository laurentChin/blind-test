import * as logger from "./logger.js";
import { API_PREFIX as BACKSTAGE_API_PREFIX } from "./themes/api.js";
import { isThemesPath } from "./themes/publicApi.js";
import { getAccessToken as getSpotifyAccessToken } from "./musicProviders/spotify.js";
import { getDeveloperToken as getAppleMusicDeveloperToken } from "./musicProviders/appleMusic.js";

function withCors(res) {
  // Node refuses an undefined header value, which would leave the request
  // unanswered: without a client URL, no origin is allowed.
  if (process.env.CLIENT_URL) {
    res.setHeader("Access-Control-Allow-Origin", process.env.CLIENT_URL);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => {
      data += chunk;
    });
    req.on("end", () => resolve(data ? JSON.parse(data) : {}));
    req.on("error", reject);
  });
}

// Handles the two music-provider token endpoints that used to live as
// standalone AWS Lambdas (see the removed `lambdas/` directory) — now plain
// routes on this same HTTP server, ahead of socket.io's own request
// listener (see index.js).
export function createHttpRequestListener(
  handleAuth,
  handleBackstage,
  handleThemes
) {
  return async (req, res) => {
    const { pathname } = new URL(req.url, `http://${req.headers.host}`);

    // Ahead of the CORS headers below: the session cookie is only meant to be
    // used from the same origin.
    if (handleAuth && pathname.startsWith("/api/auth/")) {
      try {
        await handleAuth(req, res);
      } catch (err) {
        logger.error(`request to ${pathname} failed: ${err.message}`);
        sendJson(res, 500, { error: "Authentication failed" });
      }
      return;
    }

    // The backstage's own API rides on the same session cookie.
    if (handleBackstage && pathname.startsWith(BACKSTAGE_API_PREFIX)) {
      await handleBackstage(req, res);
      return;
    }

    withCors(res);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (handleThemes && req.method === "GET" && isThemesPath(pathname)) {
      const { status, body } = await handleThemes(pathname);
      sendJson(res, status, body);
      return;
    }

    try {
      if (req.method === "GET" && pathname === "/apple-music/developer-token") {
        sendJson(res, 200, await getAppleMusicDeveloperToken());
        return;
      }

      if (req.method === "POST" && pathname === "/spotify/access-token") {
        const body = await readJsonBody(req);
        sendJson(res, 200, await getSpotifyAccessToken(body));
        return;
      }
    } catch (err) {
      logger.error(`request to ${pathname} failed: ${err.message}`);
      sendJson(res, 502, { error: "Upstream music provider request failed" });
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  };
}
