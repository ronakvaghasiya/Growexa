import assert from "node:assert/strict";
import test from "node:test";
import { RefundService } from "./refunds";

const orgId = "11111111-1111-4111-8111-111111111111";
const otherOrg = "22222222-2222-4222-8222-222222222222";

test("refund limits, duplicates, no live charges when gated", () => {
  const svc = new RefundService();
  const base = {
    invoiceOrgId: orgId,
    maxRefundableMinor: 10_000,
    alreadyRefundedMinor: 0,
    paymentCapturedAtMs: Date.parse("2026-03-01T00:00:00.000Z"),
    nowMs: Date.parse("2026-03-10T00:00:00.000Z"),
    liveChargesAllowed: false,
  };

  const first = svc.request({
    ...base,
    raw: {
      organizationId: orgId,
      invoiceId: "44444444-4444-4444-8444-444444444444",
      paymentId: "pay_1",
      amountMinor: 5_000,
      currency: "INR",
      reason: "Customer request",
      idempotencyKey: "refund-req-0001",
    },
  });
  assert.equal(first.ok, true);
  if (first.ok) {
    assert.equal(first.refund.status, "requested");
    assert.equal(first.duplicate, false);
  }

  const dup = svc.request({
    ...base,
    raw: {
      organizationId: orgId,
      invoiceId: "44444444-4444-4444-8444-444444444444",
      paymentId: "pay_1",
      amountMinor: 5_000,
      currency: "INR",
      reason: "Customer request",
      idempotencyKey: "refund-req-0001",
    },
  });
  assert.equal(dup.ok, true);
  if (dup.ok) assert.equal(dup.duplicate, true);

  const over = svc.request({
    ...base,
    alreadyRefundedMinor: 5_000,
    raw: {
      organizationId: orgId,
      invoiceId: "44444444-4444-4444-8444-444444444444",
      paymentId: "pay_1",
      amountMinor: 6_000,
      currency: "INR",
      reason: "Too much",
      idempotencyKey: "refund-req-0002",
    },
  });
  assert.equal(over.ok, false);
  if (!over.ok) assert.equal(over.errorCode, "refund_exceeds_limit");

  const cross = svc.request({
    ...base,
    raw: {
      organizationId: otherOrg,
      invoiceId: "44444444-4444-4444-8444-444444444444",
      paymentId: "pay_1",
      amountMinor: 1_000,
      currency: "INR",
      reason: "cross",
      idempotencyKey: "refund-req-0003",
    },
  });
  assert.equal(cross.ok, false);
  if (!cross.ok) assert.equal(cross.errorCode, "tenant_mismatch");
});
