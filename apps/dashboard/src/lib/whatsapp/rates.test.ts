import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_IN_RATES, estimateMessageCostUsd, resolveRate } from "./rates";

test("configurable dated rates", () => {
  const before = resolveRate(DEFAULT_IN_RATES, {
    market: "IN",
    category: "utility",
    onDate: "2020-01-01",
  });
  assert.equal(before, null);

  const rate = estimateMessageCostUsd("utility", { onDate: "2026-12-01" });
  assert.equal(rate.estimated, true);
  if (rate.estimated) assert.equal(rate.usd, 0.0014);
});
