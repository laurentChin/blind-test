import { Resend } from "resend";
import * as logger from "../logger.js";

// Without Resend (local development), the link is only printed, and only when
// asked to, since whoever reads the logs can then sign in as anybody.
export function createMagicLinkSender(env) {
  const { RESEND_API_KEY, EMAIL_FROM, AUTH_LOG_MAGIC_LINKS } = env;
  const resend =
    RESEND_API_KEY && EMAIL_FROM ? new Resend(RESEND_API_KEY) : null;

  return async ({ email, url }) => {
    if (resend) {
      // The SDK reports a refusal in its result instead of throwing.
      const { error } = await resend.emails.send({
        from: EMAIL_FROM,
        to: email,
        subject: "Your Blind test sign-in link",
        text: `Sign in to Blind test:\n${url}\n\nThe link works once and expires in 5 minutes. If you didn't ask for it, ignore this e-mail.`,
      });

      if (error) {
        logger.error(`sign-in e-mail not sent: ${error.message}`);
        throw new Error("The sign-in e-mail could not be sent");
      }

      return;
    }

    if (AUTH_LOG_MAGIC_LINKS !== "true") {
      throw new Error("No e-mail service is configured");
    }

    logger.notice(`Sign-in link for ${email}: ${url}`);
  };
}
