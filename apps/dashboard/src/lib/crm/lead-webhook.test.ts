import assert from "node:assert/strict";
import test from "node:test";
import {
  hmacSha256Hex,
  validateIngestPayload,
  verifyIngestSignature,
} from "./lead-webhook";

test("hmac signature verifies", () => {
  const secret = "test-secret-value-32chars!!!!";
  const body = '{"email":"a@b.co"}';
  const sig = hmacSha256Hex(secret, body);
  assert.equal(
    verifyIngestSignature({ secret, body, signatureHeader: `sha256=${sig}` }),
    true,
  );
  assert.equal(
    verifyIngestSignature({ secret, body, signatureHeader: "sha256=deadbeef" }),
    false,
  );
});

test("ingest payload validation", () => {
  assert.equal(validateIngestPayload({}).ok, false);
  assert.equal(validateIngestPayload({ email: "bad" }).ok, false);
  const ok = validateIngestPayload({ full_name: "Ada", email: "ada@example.com", consent: true });
  assert.equal(ok.ok, true);
});
