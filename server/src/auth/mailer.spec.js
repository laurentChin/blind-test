import { afterEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { createMagicLinkSender } from "./mailer.js";

const message = { email: "me@example.test", url: "https://example.test/in" };
const resendEnv = {
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "Blind test <no-reply@example.test>",
};

// Stands in for Resend's API: nothing leaves the machine.
const respondWith = (status, body) =>
  mock.method(globalThis, "fetch", async () => Response.json(body, { status }));

describe("createMagicLinkSender", () => {
  afterEach(() => mock.restoreAll());

  it("sends the link through Resend", async () => {
    const fetch = respondWith(200, { id: "1" });

    await createMagicLinkSender(resendEnv)(message);

    const [url, { body }] = fetch.mock.calls[0].arguments;
    const sent = JSON.parse(body);
    assert.equal(String(url), "https://api.resend.com/emails");
    assert.equal(sent.from, resendEnv.EMAIL_FROM);
    assert.equal(sent.to, message.email);
    assert.ok(sent.text.includes(message.url));
  });

  it("fails when Resend refuses the e-mail", async () => {
    respondWith(403, { name: "validation_error", message: "bad domain" });

    await assert.rejects(
      createMagicLinkSender(resendEnv)(message),
      /could not be sent/
    );
  });

  it("refuses to send when nothing is configured", async () => {
    await assert.rejects(
      createMagicLinkSender({})(message),
      /No e-mail service/
    );
  });
});
