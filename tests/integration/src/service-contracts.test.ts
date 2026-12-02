import assert from "node:assert/strict";
import test from "node:test";
import { hmacSha256Hex } from "@growexa/security/crypto";
import { ingestRazorpayWebhook } from "@growexa/billing/webhooks";
import { buildHealthPayload, healthHttpStatus } from "@growexa/observability/health";
import { createFixtureStore, ORG_A, transactionalInsert } from "./fixtures";

const webhookSecret = "whsec_integration_fixture";

test("billing webhook contract: bad signature denied without side effects", () => {
  const r = ingestRazorpayWebhook({
    rawBody: JSON.stringify({ event: "payment.captured" }),
    signatureHeader: "not-valid",
    webhookSecret,
    alreadySeen: false,
  });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.status, 401);
    assert.equal(r.errorCode, "invalid_signature");
  }
});

test("billing webhook contract: signed sandbox event accepted", () => {
  const rawBody = JSON.stringify({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: "pay_fixture",
          order_id: "order_fixture",
          notes: { organization_id: ORG_A },
        },
      },
    },
  });
  const r = ingestRazorpayWebhook({
    rawBody,
    signatureHeader: hmacSha256Hex(webhookSecret, rawBody),
    webhookSecret,
    alreadySeen: false,
  });
  assert.equal(r.ok, true);
});

test("transactional insert rolls back on forced failure", () => {
  const store = createFixtureStore();
  const before = store.leads.length;
  const result = transactionalInsert(
    store,
    { id: "lead-fail", organizationId: ORG_A, email: "fail@example.com" },
    true,
  );
  assert.equal(result.ok, false);
  assert.equal(store.leads.length, before);
  assert.equal(store.rolledBack, true);
  assert.ok(store.events.includes("rollback:lead-fail"));
});

test("health contract: unconfigured dashboard returns 503", () => {
  const payload = buildHealthPayload({
    service: "dashboard",
    env: "test",
    supabaseConfigured: false,
  });
  assert.equal(healthHttpStatus(payload), 503);
  assert.equal(payload.ok, false);
});

test("no production credentials in fixture env", () => {
  assert.equal(process.env.RAZORPAY_KEY_SECRET ?? "", "");
  assert.equal(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "", "");
  assert.notEqual(webhookSecret.includes("live"), true);
});
