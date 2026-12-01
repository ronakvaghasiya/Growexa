import assert from "node:assert/strict";
import test from "node:test";
import { aggregateAutomationAnalytics, reconcileCounts } from "./analytics";

test("tenant-scoped analytics reconcile; no invented reach", () => {
  const events = [
    {
      organizationId: "org",
      igAccountId: "ig1",
      ruleId: "r1",
      outcome: "delivered" as const,
      messageType: "dm_reply",
      createdAt: 1,
    },
    {
      organizationId: "org",
      igAccountId: "ig1",
      ruleId: "r1",
      outcome: "eligible" as const,
      messageType: "dm_reply",
      createdAt: 2,
    },
    {
      organizationId: "org",
      igAccountId: "ig1",
      ruleId: "r1",
      outcome: "failed" as const,
      messageType: "dm_reply",
      createdAt: 3,
    },
    {
      organizationId: "other",
      igAccountId: "ig9",
      ruleId: "r9",
      outcome: "delivered" as const,
      messageType: "dm_reply",
      createdAt: 4,
    },
  ];
  const rollup = aggregateAutomationAnalytics("org", events);
  assert.equal(rollup.totals.delivered, 1);
  assert.equal(rollup.totals.eligible, 1);
  assert.equal(rollup.totals.failed, 1);
  assert.equal(rollup.byRule.r1?.delivered, 1);
  assert.ok(!("reach" in rollup.totals));
  assert.equal(reconcileCounts(events, "org").ok, true);
});
