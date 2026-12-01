import assert from "node:assert/strict";
import test from "node:test";
import {
  CREDENTIAL_RECOVERY_NOTES,
  credentialAuditView,
  openCredential,
  rotateCredential,
  sealCredential,
} from "./credentials";

const V1 = "a".repeat(64);
const V2 = "b".repeat(64);

test("seal/open roundtrip; rotation; no plaintext in audit view", () => {
  const ring = { v1: V1, v2: V2 };
  const sealed = sealCredential({
    plaintext: "provider-token-xyz",
    provider: "meta",
    keyRing: ring,
    keyVersion: "v1",
  });
  assert.equal(openCredential(sealed, ring), "provider-token-xyz");
  const rotated = rotateCredential(sealed, ring, "v2");
  assert.equal(rotated.keyVersion, "v2");
  assert.ok(rotated.rotatedAt);
  assert.equal(openCredential(rotated, ring), "provider-token-xyz");
  const audit = credentialAuditView(rotated);
  assert.equal(audit.ciphertext, "[redacted]");
  assert.ok(CREDENTIAL_RECOVERY_NOTES.length >= 2);
});

test("missing key fails closed", () => {
  const sealed = sealCredential({
    plaintext: "x",
    provider: "n8n",
    keyRing: { v1: V1 },
    keyVersion: "v1",
  });
  assert.throws(() => openCredential(sealed, { v2: V2 }), /encryption_key_missing/);
});
