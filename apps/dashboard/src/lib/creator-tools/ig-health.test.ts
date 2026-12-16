import assert from "node:assert/strict";
import test from "node:test";
import { buildIgHealthReport } from "./ig-health";

test("empty IG health report never invents followers", () => {
  const report = buildIgHealthReport({ accounts: [], events: [] });
  assert.equal(report.connected, false);
  assert.equal(report.followerMetrics, null);
  assert.equal(report.automation.total, 0);
  assert.ok(report.honesty.some((h) => /not invented/i.test(h)));
});

test("connected account surfaces without fabricating metrics", () => {
  const report = buildIgHealthReport({
    accounts: [
      {
        igUserId: "ig_1",
        username: "local_creator",
        status: "connected",
        scopes: ["instagram_business_basic"],
        tokenExpiresAt: null,
      },
    ],
    events: [
      { outcome: "replied", createdAt: "2026-12-01T00:00:00.000Z" },
      { outcome: "skipped", createdAt: "2026-12-02T00:00:00.000Z" },
    ],
  });
  assert.equal(report.connected, true);
  assert.equal(report.followerMetrics, null);
  assert.equal(report.automation.total, 2);
  assert.equal(report.automation.byOutcome.replied, 1);
  assert.equal(report.accounts[0]?.username, "local_creator");
});
