import * as logger from "../logger.js";
import { createAppleClientSecret } from "./apple.js";
import { createAuth } from "./auth.js";
import { createMagicLinkSender } from "./mailer.js";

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
    apple: createAppleOptions(env),
    sendMagicLink: createMagicLinkSender(env),
  });
}

// Needs the Services ID and a key made for "Sign in with Apple", which is not
// the MusicKit one; the team is shared. A bad key only turns Apple off.
function createAppleOptions(env) {
  const {
    APPLE_TEAM_ID,
    APPLE_SIGNIN_CLIENT_ID,
    APPLE_SIGNIN_KEY_ID,
    APPLE_SIGNIN_PRIVATE_KEY,
  } = env;

  if (
    !APPLE_TEAM_ID ||
    !APPLE_SIGNIN_CLIENT_ID ||
    !APPLE_SIGNIN_KEY_ID ||
    !APPLE_SIGNIN_PRIVATE_KEY
  ) {
    return undefined;
  }

  try {
    return {
      clientId: APPLE_SIGNIN_CLIENT_ID,
      clientSecret: createAppleClientSecret({
        teamId: APPLE_TEAM_ID,
        clientId: APPLE_SIGNIN_CLIENT_ID,
        keyId: APPLE_SIGNIN_KEY_ID,
        privateKey: APPLE_SIGNIN_PRIVATE_KEY,
      }),
    };
  } catch (error) {
    logger.error(`Sign in with Apple disabled: ${error.message}`);
    return undefined;
  }
}
