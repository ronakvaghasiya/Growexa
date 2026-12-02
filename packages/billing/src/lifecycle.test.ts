import assert from "node:assert/strict";
import test from "node:test";
import { confirmCheckout, initiateCheckout } from "./checkout";
import { checkEntitlement } from "./entitlements";
import { PLAN_CATALOG } from "./plans";
import { resetMockOrders, signMockPayment } from "./razorpay";
import { RefundService } from "./refunds";
import { cancelSubscription } from "./transitions";
import { reconcileSubscriptionStatus } from "./webhooks";
import type { SubscriptionRecord } from "./types";

test.afterEach(() => resetMockOrders());

const orgId = "11111111-1111-4111-8111-111111111111";
const subId = "33333333-3333-4333-8333-333333333333";
const plan = PLAN_CATALOG.find((p) => p.code === "starter" && p.interval === "month")!;
const sandboxEnv = {
  RAZORPAY_KEY_ID: "rzp_test_key",
  RAZORPAY_KEY_SECRET: "test_secret",
};

test("subscription lifecycle: checkout → verify → cancel → revoke on renewal failure", async () => {
  const init = await initiateCheckout(
    {
      organizationId: orgId,
      planVersionId: plan.id,
      interval: "month",
      idempotencyKey: "lifecycle-checkout-1",
    },
    sandboxEnv,
  );
  assert.equal(init.ok, true);
  if (!init.ok) return;

  const paymentId = "pay_life_1";
  const signature = signMockPayment(init.order.id, paymentId, sandboxEnv.RAZORPAY_KEY_SECRET);
  const confirmed = confirmCheckout(
    {
      organizationId: orgId,
      planVersionId: plan.id,
      orderId: init.order.id,
      paymentId,
      signature,
      idempotencyKey: "lifecycle-confirm-1",
    },
    sandboxEnv.RAZORPAY_KEY_SECRET,
  );
  assert.equal(confirmed.ok, true);
  if (!confirmed.ok) return;
  assert.equal(confirmed.entitlementActivate, true);

  const subscription: SubscriptionRecord = {
    id: subId,
    organizationId: orgId,
    planVersionId: plan.id,
    status: "active",
    provider: "razorpay",
    providerSubscriptionId: "sub_life",
    providerCustomerId: "cus_life",
    currentPeriodStart: "2026-03-01T00:00:00.000Z",
    currentPeriodEnd: "2026-04-01T00:00:00.000Z",
    cancelAtPeriodEnd: false,
    pendingPlanVersionId: null,
    pendingEffectiveAt: null,
    idempotencyKey: "life-sub",
  };

  const entitled = checkEntitlement({
    organizationId: orgId,
    subscription,
    planVersionId: plan.id,
    feature: "crm",
    nowMs: Date.parse("2026-03-15T00:00:00.000Z"),
  });
  assert.equal(entitled.allowed, true);

  const canceled = cancelSubscription(subscription, {
    organizationId: orgId,
    subscriptionId: subId,
    confirm: true,
  });
  assert.equal(canceled.ok, true);

  const renewalFail = reconcileSubscriptionStatus("subscription.halted");
  assert.equal(renewalFail.revokeEntitlement, true);

  const revoked = checkEntitlement({
    organizationId: orgId,
    subscription: { ...subscription, status: "expired" },
    planVersionId: plan.id,
    feature: "crm",
    nowMs: Date.parse("2026-03-15T00:00:00.000Z"),
  });
  assert.equal(revoked.allowed, false);

  const refunds = new RefundService();
  const refund = refunds.request({
    raw: {
      organizationId: orgId,
      invoiceId: "44444444-4444-4444-8444-444444444444",
      paymentId,
      amountMinor: 1000,
      currency: "INR",
      reason: "Lifecycle test refund",
      idempotencyKey: "lifecycle-refund-1",
    },
    invoiceOrgId: orgId,
    maxRefundableMinor: plan.amountMinor,
    alreadyRefundedMinor: 0,
    paymentCapturedAtMs: Date.parse("2026-03-01T00:00:00.000Z"),
    nowMs: Date.parse("2026-03-10T00:00:00.000Z"),
    liveChargesAllowed: false,
  });
  assert.equal(refund.ok, true);
  if (refund.ok) assert.equal(refund.refund.status, "requested");
});
