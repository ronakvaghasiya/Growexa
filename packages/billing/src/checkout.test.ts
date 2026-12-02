import assert from "node:assert/strict";
import test from "node:test";
import { confirmCheckout, initiateCheckout } from "./checkout";
import { resetMockOrders, signMockPayment } from "./razorpay";
import { PLAN_CATALOG } from "./plans";

test.afterEach(() => resetMockOrders());

const orgId = "11111111-1111-4111-8111-111111111111";
const monthly = PLAN_CATALOG.find((p) => p.interval === "month" && p.code === "starter")!;
const annual = PLAN_CATALOG.find((p) => p.interval === "year" && p.code === "starter")!;

const sandboxEnv = {
  RAZORPAY_KEY_ID: "rzp_test_key",
  RAZORPAY_KEY_SECRET: "test_secret",
};

test("monthly checkout computes server amount and renewal terms", async () => {
  const r = await initiateCheckout(
    {
      organizationId: orgId,
      planVersionId: monthly.id,
      interval: "month",
      idempotencyKey: "checkout-month-1",
    },
    sandboxEnv,
  );
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.amount.amountMinor, monthly.amountMinor);
    assert.equal(r.pricesApproved, false);
    assert.match(r.renewalTerms, /Monthly renewal/);
    assert.equal(r.order.mock, true);
  }
});

test("annual checkout verifies interval and terms", async () => {
  const r = await initiateCheckout(
    {
      organizationId: orgId,
      planVersionId: annual.id,
      interval: "year",
      idempotencyKey: "checkout-year-1",
    },
    sandboxEnv,
  );
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.interval, "year");
    assert.match(r.renewalTerms, /Annual renewal/);
    assert.match(r.renewalTerms, /No hidden fees/);
  }
});

test("duplicate checkout idempotent", async () => {
  const a = await initiateCheckout(
    {
      organizationId: orgId,
      planVersionId: monthly.id,
      interval: "month",
      idempotencyKey: "checkout-dup-0001",
    },
    sandboxEnv,
  );
  const b = await initiateCheckout(
    {
      organizationId: orgId,
      planVersionId: monthly.id,
      interval: "month",
      idempotencyKey: "checkout-dup-0001",
    },
    sandboxEnv,
  );
  assert.equal(a.ok && b.ok, true);
  if (a.ok && b.ok) assert.equal(a.order.id, b.order.id);
});

test("confirm refuses invalid signature — no entitlement", () => {
  const r = confirmCheckout(
    {
      organizationId: orgId,
      planVersionId: monthly.id,
      orderId: "order_1",
      paymentId: "pay_1",
      signature: "00".repeat(32),
      idempotencyKey: "checkout-conf-0001",
    },
    "test_secret",
  );
  assert.equal(r.ok, false);
  assert.equal(r.entitlementActivate, false);
});

test("confirm activates only after verified signature", () => {
  const orderId = "order_ok";
  const paymentId = "pay_ok";
  const signature = signMockPayment(orderId, paymentId, "test_secret");
  const r = confirmCheckout(
    {
      organizationId: orgId,
      planVersionId: monthly.id,
      orderId,
      paymentId,
      signature,
      idempotencyKey: "checkout-conf-0002",
    },
    "test_secret",
  );
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.entitlementActivate, true);
    assert.equal(r.subscriptionStatus, "active");
  }
});

test("checkout gated without razorpay keys", async () => {
  const r = await initiateCheckout({
    organizationId: orgId,
    planVersionId: monthly.id,
    interval: "month",
    idempotencyKey: "checkout-no-keys-1",
  }, {});
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.errorCode, "payments_unconfigured");
});
