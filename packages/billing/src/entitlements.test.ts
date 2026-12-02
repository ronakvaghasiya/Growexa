import assert from "node:assert/strict";
import test from "node:test";
import { buildSubscriptionSnapshot, checkEntitlement } from "./entitlements";
import { PLAN_CATALOG } from "./plans";
import type { SubscriptionRecord } from "./types";

const orgId = "11111111-1111-4111-8111-111111111111";
const otherOrg = "22222222-2222-4222-8222-222222222222";
const plan = PLAN_CATALOG.find((p) => p.code === "starter" && p.interval === "month")!;

const subscription: SubscriptionRecord = {
  id: "33333333-3333-4333-8333-333333333333",
  organizationId: orgId,
  planVersionId: plan.id,
  status: "active",
  provider: "razorpay",
  providerSubscriptionId: null,
  providerCustomerId: null,
  currentPeriodStart: "2026-03-01T00:00:00.000Z",
  currentPeriodEnd: "2026-04-01T00:00:00.000Z",
  cancelAtPeriodEnd: false,
  pendingPlanVersionId: null,
  pendingEffectiveAt: null,
  idempotencyKey: "e1",
};

test("default deny without subscription", () => {
  const d = checkEntitlement({
    organizationId: orgId,
    subscription: null,
    planVersionId: null,
    feature: "crm",
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.reason, "no_subscription");
});

test("cross-tenant denied", () => {
  const d = checkEntitlement({
    organizationId: otherOrg,
    subscription,
    planVersionId: plan.id,
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.reason, "cross_tenant");
});

test("expired plan denied", () => {
  const d = checkEntitlement({
    organizationId: orgId,
    subscription,
    planVersionId: plan.id,
    nowMs: Date.parse("2026-05-01T00:00:00.000Z"),
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.reason, "expired");
});

test("quota exceeded denied", () => {
  const d = checkEntitlement({
    organizationId: orgId,
    subscription,
    planVersionId: plan.id,
    usage: { seatsUsed: 1, leadsUsed: 9999, aiCreditsUsed: 0 },
    nowMs: Date.parse("2026-03-15T00:00:00.000Z"),
  });
  assert.equal(d.allowed, false);
  if (!d.allowed) assert.equal(d.reason, "quota_exceeded");
});

test("allowed when within limits", () => {
  const d = checkEntitlement({
    organizationId: orgId,
    subscription,
    planVersionId: plan.id,
    feature: "crm",
    usage: { seatsUsed: 1, leadsUsed: 10, aiCreditsUsed: 1 },
    nowMs: Date.parse("2026-03-15T00:00:00.000Z"),
  });
  assert.equal(d.allowed, true);
});

test("snapshot unavailable when billing not configured", () => {
  const s = buildSubscriptionSnapshot({
    billingConfigured: false,
    subscription,
    planVersionId: plan.id,
    pricesApproved: false,
    billingActionsEnabled: true,
  });
  assert.equal(s.available, false);
  assert.equal(s.billingActionsEnabled, false);
});
