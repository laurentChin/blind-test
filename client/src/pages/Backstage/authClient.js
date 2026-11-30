import { createAuthClient } from "better-auth/react";
import { adminClient, magicLinkClient } from "better-auth/client/plugins";
import { passkeyClient } from "@better-auth/passkey/client";

// No baseURL: /api/auth is served from the same origin (a proxy in
// development), which keeps the session cookie first-party.
const authClient = createAuthClient({
  plugins: [magicLinkClient(), passkeyClient(), adminClient()],
});

const ROLE = {
  REGULAR: "regular",
  ADMINISTRATOR: "administrator",
};

export { authClient, ROLE };
