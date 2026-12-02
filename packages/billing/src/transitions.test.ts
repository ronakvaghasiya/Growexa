import assert from "node:assert/strict";
import test from "node:test";
import { cancelSubscription, previewUpgrade, scheduleDowngrade } from "./transitions";
import { PLAN_CATALOG } from "./plans";
import type { SubscriptionRecord } from "./types";

const orgId = "11111111-1111-4111-8111-111111111111";
const otherOrg = "22222222-2222-4222-8222-222222222222";
const subId = "33333333-3333-4333-8333-333333333333";
const starter = PLAN_CATALOG.find((p) => p.code === "starter" && p.interval === "month")!;
const growth = PLAN_CATALOG.find((p) => p.code === "growth" && p.interval === "month")!;

function sub(overrides: Partial<SubscriptionRecord> = {}): SubscriptionRecord {
  return {
    id: subId,
    organizationId: orgId,
    planVersionId: starter.id,
    status: "active",
    provider: "razorpay",
    providerSubscriptionId: "sub_x",
    providerCustomerId: "cus_x",
    currentPeriodStart: "2026-03-01T00:00:00.000Z",
    currentPeriodEnd: "2026-04-01T00:00:00.000Z",
    cancelAtPeriodEnd: false,
    pendingPlanVersionId: null,
    pendingEffectiveAt: null,
    idempotencyKey: "sub-idem",
    ...overrides,
  };
}

test("upgrade preview shows prorated net charge", () => {
  const r = previewUpgrade(sub(), starter.id, {
    organizationId: orgId,
    subscriptionId: subId,
    targetPlanVersionId: growth.id,
    nowMs: Date.parse("2026-03-16T00:00:00.000Z"),
  });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.data.confirmationRequired, true);
    assert.ok(r.data.netCharge.amountMinor > 0);
    assert.match(r.data.message, /verified payment/i);
  }
});

test("upgrade denies cross-tenant", () => {
  const r = previewUpgrade(sub(), starter.id, {
    organizationId: otherOrg,
    subscriptionId: subId,
    targetPlanVersionId: growth.id,
  });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.errorCode, "tenant_mismatch");
});

test("downgrade schedules at period end without silent charge", () => {
  const r = scheduleDowngrade(sub({ planVersionId: growth.id }), growth.id, {
    organizationId: orgId,
    subscriptionId: subId,
    targetPlanVersionId: starter.id,
  });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.data.silentCharge, false);
    assert.equal(r.data.effectiveAt, "2026-04-01T00:00:00.000Z");
    assert.equal(r.data.currentAccessPreservedUntil, "2026-04-01T00:00:00.000Z");
  }
});

test("cancel is idempotent and preserves access expiry", () => {
  const first = cancelSubscription(sub(), {
    organizationId: orgId,
    subscriptionId: subId,
    confirm: true,
  });
  assert.equal(first.ok, true);
  const second = cancelSubscription(
    sub({ status: "canceling", cancelAtPeriodEnd: true }),
    { organizationId: orgId, subscriptionId: subId, confirm: true },
  );
  assert.equal(second.ok, true);
  if (second.ok) {
    assert.equal(second.data.renewalStopped, true);
    assert.equal(second.data.accessExpiresAt, "2026-04-01T00:00:00.000Z");
  }
});
