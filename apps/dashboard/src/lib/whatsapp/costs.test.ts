import assert from "node:assert/strict";
import test from "node:test";
import { aggregateSpend, attachEstimatedCost, reconcileReceipt, wouldExceedCap } from "./costs";

test("dated rates estimate; distinguish billed; enforce cap", () => {
  const est = attachEstimatedCost("marketing", { market: "IN", onDate: "2026-11-01" });
  assert.ok("estimatedUsd" in est);
  if ("estimatedUsd" in est) {
    assert.equal(est.estimatedUsd, 0.0118);
  }

  const line = {
    organizationId: "org",
    messageId: "m1",
    category: "marketing" as const,
    estimatedUsd: 0.0118,
    billedUsd: null,
    createdAt: Date.now(),
  };
  const billed = reconcileReceipt(line, 0.0118);
  assert.equal(billed.billedUsd, 0.0118);

  const snap = aggregateSpend([billed], "org", {
    organizationId: "org",
    monthlyCapUsd: 0.01,
    alertUsd: 0.005,
  });
  assert.equal(snap.capExceeded, true);
  assert.equal(snap.alertTriggered, true);
  assert.equal(
    wouldExceedCap(
      aggregateSpend([], "org", { organizationId: "org", monthlyCapUsd: 0.02, alertUsd: null }),
      { organizationId: "org", monthlyCapUsd: 0.02, alertUsd: null },
      0.03,
    ),
    true,
  );
});
