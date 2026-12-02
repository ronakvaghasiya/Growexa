import assert from "node:assert/strict";
import test from "node:test";
import {
  createCheckoutOrder,
  resetMockOrders,
  signMockPayment,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from "./razorpay";
import { hmacSha256Hex } from "@growexa/security/crypto";
import { money } from "./money";

test.afterEach(() => resetMockOrders());

const sandboxEnv = {
  RAZORPAY_KEY_ID: "rzp_test_key",
  RAZORPAY_KEY_SECRET: "test_secret",
  RAZORPAY_MODE: "sandbox",
};

test("verifyPaymentSignature accepts valid HMAC", () => {
  const orderId = "order_abc";
  const paymentId = "pay_xyz";
  const sig = signMockPayment(orderId, paymentId, "test_secret");
  assert.equal(
    verifyPaymentSignature({ orderId, paymentId, signature: sig, keySecret: "test_secret" }),
    true,
  );
  assert.equal(
    verifyPaymentSignature({ orderId, paymentId, signature: "deadbeef", keySecret: "test_secret" }),
    false,
  );
});

test("verifyWebhookSignature on raw body", () => {
  const body = '{"event":"payment.captured"}';
  const secret = "whsec";
  const sig = hmacSha256Hex(secret, body);
  assert.equal(verifyWebhookSignature({ rawBody: body, signatureHeader: sig, webhookSecret: secret }), true);
  assert.equal(verifyWebhookSignature({ rawBody: body, signatureHeader: "nope", webhookSecret: secret }), false);
});

test("createCheckoutOrder sandbox is idempotent and mock", async () => {
  const a = await createCheckoutOrder(
    {
      amount: money(99_900),
      receipt: "r1",
      idempotencyKey: "idem-order-1",
    },
    sandboxEnv,
  );
  const b = await createCheckoutOrder(
    {
      amount: money(99_900),
      receipt: "r1",
      idempotencyKey: "idem-order-1",
    },
    sandboxEnv,
  );
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  if (a.ok && b.ok) {
    assert.equal(a.order.id, b.order.id);
    assert.equal(a.order.mock, true);
    assert.equal(a.order.amount, 99_900);
  }
});

test("createCheckoutOrder fails closed without keys", async () => {
  const r = await createCheckoutOrder({
    amount: money(100),
    receipt: "r",
    idempotencyKey: "idem-x",
  }, {});
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.errorCode, "razorpay_unconfigured");
});

test("live mode without approvals never calls provider", async () => {
  let called = false;
  const r = await createCheckoutOrder(
    { amount: money(100), receipt: "r", idempotencyKey: "idem-live" },
    {
      RAZORPAY_KEY_ID: "rzp_live",
      RAZORPAY_KEY_SECRET: "sec",
      RAZORPAY_MODE: "live",
    },
    async () => {
      called = true;
      return new Response("{}", { status: 200 });
    },
  );
  assert.equal(called, false);
  assert.equal(r.ok, false);
});
