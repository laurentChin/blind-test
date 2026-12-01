import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import jwt from "jsonwebtoken";
import { createAppleClientSecret, APPLE_ISSUER } from "./apple.js";

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "P-256",
});
const pem = privateKey.export({ type: "pkcs8", format: "pem" });
const options = {
  teamId: "TEAM123456",
  clientId: "fr.example.signin",
  keyId: "KEY1234567",
};

describe("createAppleClientSecret", () => {
  it("signs the claims Apple expects", () => {
    const secret = createAppleClientSecret({ ...options, privateKey: pem });
    const { header, payload } = jwt.verify(secret, publicKey, {
      algorithms: ["ES256"],
      complete: true,
    });

    assert.equal(header.kid, options.keyId);
    assert.equal(payload.iss, options.teamId);
    assert.equal(payload.sub, options.clientId);
    assert.equal(payload.aud, APPLE_ISSUER);
    assert.ok(payload.exp - payload.iat <= 15777000);
  });

  it("accepts a key stored on one line with escaped line breaks", () => {
    const oneLine = pem.trim().replace(/\n/g, "\\n");
    const secret = createAppleClientSecret({ ...options, privateKey: oneLine });

    assert.ok(jwt.verify(secret, publicKey, { algorithms: ["ES256"] }));
  });

  it("throws on a key that is not a private key", () => {
    assert.throws(() =>
      createAppleClientSecret({ ...options, privateKey: "nope" })
    );
  });
});
