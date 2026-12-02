import assert from "node:assert/strict";
import test from "node:test";
import { hmacSha256Hex } from "@growexa/security/crypto";
import { ingestRazorpayWebhook, reconcileSubscriptionStatus } from "./webhooks";

const secret = "whsec_test";

function signed(body: object) {
  const rawBody = JSON.stringify(body);
  return {
    rawBody,
    signatureHeader: hmacSha256Hex(secret, rawBody),
  };
}

test("invalid signature denied", () => {
  const r = ingestRazorpayWebhook({
    rawBody: "{}",
    signatureHeader: "bad",
    webhookSecret: secret,
    alreadySeen: false,
  });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.errorCode, "invalid_signature");
    assert.equal(r.status, 401);
  }
});

test("unconfigured webhook secret denied", () => {
  const r = ingestRazorpayWebhook({
    rawBody: "{}",
    signatureHeader: "x",
    webhookSecret: undefined,
    alreadySeen: false,
  });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.errorCode, "webhook_unconfigured");
});

test("duplicate events handled idempotently", () => {
  const { rawBody, signatureHeader } = signed({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_1",
          order_id: "order_1",
          notes: { organization_id: "11111111-1111-4111-8111-111111111111" },
        },
      },
    },
  });
  const first = ingestRazorpayWebhook({
    rawBody,
    signatureHeader,
    webhookSecret: secret,
    alreadySeen: false,
  });
  const dup = ingestRazorpayWebhook({
    rawBody,
    signatureHeader,
    webhookSecret: secret,
    alreadySeen: true,
  });
  assert.equal(first.ok, true);
  assert.equal(dup.ok, true);
  if (first.ok && dup.ok) {
    assert.equal(first.status, "accepted");
    assert.equal(dup.status, "duplicate");
    assert.equal(dup.shouldReconcile, false);
    assert.equal(first.shouldReconcile, true);
  }
});

test("reconcile maps cancellation to revoke", () => {
  assert.deepEqual(reconcileSubscriptionStatus("subscription.cancelled"), {
    status: "canceled",
    revokeEntitlement: true,
  });
  assert.deepEqual(reconcileSubscriptionStatus("payment.captured"), {
    status: "active",
    revokeEntitlement: false,
  });
});
