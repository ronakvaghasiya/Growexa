import assert from "node:assert/strict";
import test from "node:test";
import { hmacSha256Hex } from "./crypto";
import {
  decideWebhookIngest,
  markWebhookSeen,
  resetWebhookSeenStore,
  verifyHmacSha256Signature,
  verifyMetaSignature,
  wasWebhookSeen,
} from "./webhooks";

test("rejects invalid signatures; accepts valid Meta header", () => {
  const secret = "app-secret";
  const body = '{"object":"page"}';
  const sig = hmacSha256Hex(secret, body);
  assert.equal(
    verifyMetaSignature({
      appSecret: secret,
      rawBody: body,
      signatureHeader: `sha256=${sig}`,
    }),
    true,
  );
  assert.equal(
    verifyHmacSha256Signature({
      secret,
      rawBody: body,
      signatureHeader: "sha256=deadbeef",
    }),
    false,
  );
  assert.equal(
    verifyMetaSignature({ appSecret: secret, rawBody: body, signatureHeader: null }),
    false,
  );
});

test("duplicate events marked; invalid signature fails closed", () => {
  resetWebhookSeenStore();
  const secret = "s";
  const body = '{"id":"1"}';
  const sig = `sha256=${hmacSha256Hex(secret, body)}`;
  const first = decideWebhookIngest({
    rawBody: body,
    signatureHeader: sig,
    appSecret: secret,
    providerEventId: "evt-1",
    alreadySeen: false,
  });
  assert.equal(first.ok, true);
  if (first.ok) {
    markWebhookSeen(`tenant:${first.providerEventId}`);
    assert.equal(wasWebhookSeen(`tenant:${first.providerEventId}`), true);
  }
  const dup = decideWebhookIngest({
    rawBody: body,
    signatureHeader: sig,
    appSecret: secret,
    providerEventId: "evt-1",
    alreadySeen: true,
  });
  assert.equal(dup.ok, true);
  if (dup.ok) assert.equal(dup.status, "duplicate");

  const bad = decideWebhookIngest({
    rawBody: body,
    signatureHeader: "sha256=00",
    appSecret: secret,
    providerEventId: "evt-2",
    alreadySeen: false,
  });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.errorCode, "invalid_signature");
});
