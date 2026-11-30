import * as logger from "../logger.js";
import { createAuth } from "./auth.js";

// No e-mail service yet (#110): the link is only printed, and only when asked
// to, since whoever reads the logs can then sign in as anybody.
function createMagicLinkSender(env) {
  return async ({ email, url }) => {
    if (env.AUTH_LOG_MAGIC_LINKS !== "true") {
      throw new Error("No e-mail service is configured");
    }

    logger.notice(`Sign-in link for ${email}: ${url}`);
  };
}

// Authentication needs a database and a secret; without them the server runs
// the game alone, as before.
export function createAuthFromEnv(pool, env = process.env) {
  const { BETTER_AUTH_SECRET, BETTER_AUTH_URL, CLIENT_URL } = env;

  if (!pool || !BETTER_AUTH_SECRET || !BETTER_AUTH_URL) {
    logger.info(
      "Authentication disabled (needs DATABASE_URL, BETTER_AUTH_SECRET and BETTER_AUTH_URL)"
    );
    return null;
  }

  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = env;

  return createAuth({
    database: pool,
    secret: BETTER_AUTH_SECRET,
    baseURL: BETTER_AUTH_URL,
    appURL: env.BACKSTAGE_URL || CLIENT_URL,
    google:
      GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
        ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }
        : undefined,
    sendMagicLink: createMagicLinkSender(env),
  });
}
