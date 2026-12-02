import assert from "node:assert/strict";
import test from "node:test";
import {
  assertChargeAllowed,
  evaluateBillingGates,
  isLiveChargesAllowed,
  isSandboxCheckoutAllowed,
} from "./gates";

test("live charges fail-closed without keys/approvals", () => {
  assert.equal(isLiveChargesAllowed({}), false);
  assert.equal(
    isLiveChargesAllowed({
      RAZORPAY_KEY_ID: "rzp_live_x",
      RAZORPAY_KEY_SECRET: "secret",
      RAZORPAY_MODE: "live",
    }),
    false,
  );
  assert.equal(
    isLiveChargesAllowed({
      RAZORPAY_KEY_ID: "rzp_live_x",
      RAZORPAY_KEY_SECRET: "secret",
      RAZORPAY_MODE: "live",
      GROWEXA_PRICES_APPROVED: "true",
      GROWEXA_PAYMENTS_LIVE: "true",
    }),
    true,
  );
});

test("sandbox allowed with keys in sandbox mode only", () => {
  assert.equal(isSandboxCheckoutAllowed({}), false);
  assert.equal(
    isSandboxCheckoutAllowed({
      RAZORPAY_KEY_ID: "rzp_test_x",
      RAZORPAY_KEY_SECRET: "secret",
    }),
    true,
  );
  assert.equal(
    isSandboxCheckoutAllowed({
      RAZORPAY_KEY_ID: "rzp_live_x",
      RAZORPAY_KEY_SECRET: "secret",
      RAZORPAY_MODE: "live",
    }),
    false,
  );
});

test("evaluateBillingGates lists reasons", () => {
  const g = evaluateBillingGates({});
  assert.equal(g.liveChargesAllowed, false);
  assert.ok(g.reasons.some((r) => /RAZORPAY_KEY/i.test(r)));
  assert.ok(g.reasons.some((r) => /PRICES_APPROVED/i.test(r)));
});

test("assertChargeAllowed throws when gated", () => {
  assert.throws(() => assertChargeAllowed({}, "live"), /live_charges_gated/);
  assert.throws(() => assertChargeAllowed({}, "sandbox"), /sandbox_checkout_gated/);
});
