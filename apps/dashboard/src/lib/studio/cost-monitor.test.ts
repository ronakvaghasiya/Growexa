import assert from "node:assert/strict";
import test from "node:test";
import { buildCostMonitorSnapshot, wouldExceedTokenCap } from "./cost-monitor";

test("aggregates estimated costs by tool and flags caps", () => {
  const now = new Date("2026-12-15T12:00:00.000Z");
  const snap = buildCostMonitorSnapshot(
    "org1",
    [
      {
        organizationId: "org1",
        feature: "studio_caption",
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
        model: "gpt-4o-mini",
        createdAt: "2026-12-02T00:00:00.000Z",
      },
      {
        organizationId: "other",
        feature: "studio_caption",
        inputTokens: 9_000_000,
        outputTokens: 9_000_000,
        model: "gpt-4o-mini",
        createdAt: "2026-12-02T00:00:00.000Z",
      },
    ],
    {
      GROWEXA_AI_INPUT_USD_PER_1M: "0.15",
      GROWEXA_AI_OUTPUT_USD_PER_1M: "0.60",
      GROWEXA_AI_MONTHLY_TOKEN_CAP: "1500000",
      GROWEXA_AI_SPEND_ALERT_USD: "0.5",
    },
    now,
  );

  assert.equal(snap.billingKind, "estimated_not_billed");
  assert.equal(snap.totalInputTokens, 1_000_000);
  assert.ok(Math.abs(snap.estimatedTotal.totalUsd - 0.75) < 1e-9);
  assert.equal(snap.tokenCapExceeded, true);
  assert.equal(snap.spendAlertTriggered, true);
  assert.equal(wouldExceedTokenCap(snap, 1, 0), true);
});
