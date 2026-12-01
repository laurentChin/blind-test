import jwt from "jsonwebtoken";

const APPLE_ISSUER = "https://appleid.apple.com";
const SECRET_TTL_SECONDS = 15777000; // ~6 months, Apple's maximum

// Apple has no static client secret: it is a token signed with the private key
// of a "Sign in with Apple" key, which has to be renewed before it expires.
// It is made when the server starts, and every deploy restarts the server.
export function createAppleClientSecret({
  teamId,
  clientId,
  keyId,
  privateKey,
}) {
  return jwt.sign({}, privateKey.replace(/\\n/g, "\n"), {
    algorithm: "ES256",
    issuer: teamId,
    subject: clientId,
    audience: APPLE_ISSUER,
    expiresIn: SECRET_TTL_SECONDS,
    keyid: keyId,
  });
}

export { APPLE_ISSUER };
