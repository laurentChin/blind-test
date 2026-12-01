import { betterAuth } from "better-auth";
import { admin, magicLink } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";
import { passkey } from "@better-auth/passkey";
import { APPLE_ISSUER } from "./apple.js";
import { ROLE } from "./roles.js";

// Only what the backstage needs out of what the admin plugin can do: no
// impersonation, no password or e-mail change, no deletion.
const accessControl = createAccessControl(defaultStatements);
const roles = {
  [ROLE.REGULAR]: accessControl.newRole({ user: [], session: [] }),
  [ROLE.ADMINISTRATOR]: accessControl.newRole({
    user: ["list", "get", "set-role"],
    session: ["list", "revoke"],
  }),
};

// There is no password: an account is created and recovered with a link sent
// by e-mail, which also proves the address, and a passkey can then be added
// to it for the following sign-ins.
export function createAuth({
  database,
  secret,
  baseURL,
  appURL,
  google,
  apple,
  sendMagicLink,
}) {
  return betterAuth({
    appName: "Blind test",
    database,
    secret,
    baseURL,
    // Apple sends the browser back with a POST coming from its own origin.
    trustedOrigins: apple ? [appURL, APPLE_ISSUER] : [appURL],
    socialProviders: {
      ...(google && { google }),
      ...(apple && { apple }),
    },
    // Better Auth only limits in production mode by default, which nothing
    // here declares. Counters are in memory, like the rest of the server.
    rateLimit: { enabled: true },
    advanced: {
      database: { generateId: "uuid" },
      // Set by the web server in front, overwriting whatever a client sends.
      // Requests without it all share one counter.
      ipAddress: { ipAddressHeaders: ["x-real-ip"] },
    },
    plugins: [
      magicLink({
        sendMagicLink,
        storeToken: "hashed",
        // Each request sends an e-mail out of a limited quota.
        rateLimit: { window: 60 * 60, max: 5 },
      }),
      passkey({
        rpID: new URL(appURL).hostname,
        rpName: "Blind test",
        origin: new URL(appURL).origin,
      }),
      admin({
        ac: accessControl,
        roles,
        defaultRole: ROLE.REGULAR,
        adminRoles: [ROLE.ADMINISTRATOR],
      }),
    ],
  });
}
