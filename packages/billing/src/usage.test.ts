import assert from "node:assert/strict";
import test from "node:test";
import { UsageTracker, billingPeriodFor } from "./usage";

const orgA = "11111111-1111-4111-8111-111111111111";
const orgB = "22222222-2222-4222-8222-222222222222";

test("atomic counters + idempotent event ids", () => {
  const t = new UsageTracker();
  const period = billingPeriodFor(new Date("2026-03-15T12:00:00Z"));
  const a = t.record({
    organizationId: orgA,
    meter: "ai_credits",
    quantity: 5,
    idempotencyKey: "usage-evt-0001",
    ...period,
  });
  const dup = t.record({
    organizationId: orgA,
    meter: "ai_credits",
    quantity: 5,
    idempotencyKey: "usage-evt-0001",
    ...period,
  });
  const b = t.record({
    organizationId: orgA,
    meter: "ai_credits",
    quantity: 3,
    idempotencyKey: "usage-evt-0002",
    ...period,
  });
  assert.equal(a.ok && dup.ok && b.ok, true);
  if (a.ok && dup.ok && b.ok) {
    assert.equal(a.duplicate, false);
    assert.equal(dup.duplicate, true);
    assert.equal(dup.aggregate.total, 5);
    assert.equal(b.aggregate.total, 8);
  }
});

test("tenant isolation on usage", () => {
  const t = new UsageTracker();
  const period = billingPeriodFor(new Date("2026-03-15T12:00:00Z"));
  t.record({
    organizationId: orgA,
    meter: "leads",
    quantity: 2,
    idempotencyKey: "usage-lead-0001",
    ...period,
  });
  assert.equal(t.belongsToTenant("usage-lead-0001", orgA), true);
  assert.equal(t.belongsToTenant("usage-lead-0001", orgB), false);
  assert.equal(t.getAggregate(orgB, "leads", period.periodStart, period.periodEnd), 0);
});
