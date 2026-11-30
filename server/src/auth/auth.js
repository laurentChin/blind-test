import { betterAuth } from "better-auth";
import { admin, magicLink } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";
import { passkey } from "@better-auth/passkey";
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
  sendMagicLink,
}) {
  return betterAuth({
    appName: "Blind test",
    database,
    secret,
    baseURL,
    trustedOrigins: [appURL],
    socialProviders: google ? { google } : {},
    advanced: { database: { generateId: "uuid" } },
    plugins: [
      magicLink({ sendMagicLink, storeToken: "hashed" }),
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
