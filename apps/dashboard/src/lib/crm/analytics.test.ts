import assert from "node:assert/strict";
import test from "node:test";
import { aggregateLeadAnalytics } from "./analytics";

test("aggregates without fabricating metrics", () => {
  const empty = aggregateLeadAnalytics([]);
  assert.equal(empty.leadCount, 0);
  assert.equal(empty.conversionRate, null);
  assert.equal(empty.medianFirstResponseHours, null);

  const stats = aggregateLeadAnalytics([
    {
      status: "won",
      source: "web",
      created_at: "2026-12-01T00:00:00Z",
      contacted_at: "2026-12-01T02:00:00Z",
    },
    {
      status: "lost",
      source: null,
      created_at: "2026-12-01T00:00:00Z",
      contacted_at: null,
    },
  ]);
  assert.equal(stats.leadCount, 2);
  assert.equal(stats.conversionRate, 0.5);
  assert.equal(stats.bySource.unknown, 1);
  assert.equal(stats.medianFirstResponseHours, 2);
});
