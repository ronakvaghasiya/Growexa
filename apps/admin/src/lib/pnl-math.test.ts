import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPnlSnapshot, formatInrMinor } from "./pnl-math";

test("zeros are honest verified revenue and derived net", () => {
  const snap = buildPnlSnapshot({
    recognizedRevenueMinor: 0,
    collectedTaxReserveMinor: 0,
    cashInMinor: 0,
    opexActualMinor: 0,
    opexEstimatedMinor: 0,
    directCostsMinor: 0,
    paidInvoiceCount: 0,
    expenseCount: 0,
  });
  const revenue = snap.lines.find((l) => l.key === "recognized_revenue");
  const net = snap.lines.find((l) => l.key === "estimated_net");
  assert.equal(revenue?.valueMinor, 0);
  assert.equal(revenue?.provenance, "verified");
  assert.equal(net?.valueMinor, 0);
  assert.equal(net?.provenance, "derived");
  assert.equal(snap.estimatedNetMinor, 0);
});

test("excludes GST from recognized revenue path via inputs", () => {
  const snap = buildPnlSnapshot({
    recognizedRevenueMinor: 10_000_00,
    collectedTaxReserveMinor: 1_800_00,
    cashInMinor: 11_800_00,
    opexActualMinor: 2_000_00,
    opexEstimatedMinor: 500_00,
    directCostsMinor: 100_00,
    paidInvoiceCount: 2,
    expenseCount: 3,
  });
  assert.equal(snap.estimatedNetMinor, 10_000_00 - 2_000_00 - 100_00);
  const estimatedOpex = snap.lines.find((l) => l.key === "opex_estimated");
  assert.equal(estimatedOpex?.valueMinor, 500_00);
  // estimated opex must not reduce net
  assert.notEqual(snap.estimatedNetMinor, 10_000_00 - 2_000_00 - 100_00 - 500_00);
});

test("direct costs Unavailable does not invent COGS", () => {
  const snap = buildPnlSnapshot({
    recognizedRevenueMinor: 1_000_00,
    collectedTaxReserveMinor: 0,
    cashInMinor: 1_000_00,
    opexActualMinor: 200_00,
    opexEstimatedMinor: 0,
    directCostsMinor: null,
    paidInvoiceCount: 1,
    expenseCount: 1,
  });
  const direct = snap.lines.find((l) => l.key === "direct_costs");
  assert.equal(direct?.valueMinor, null);
  assert.equal(direct?.provenance, "unavailable");
  assert.equal(snap.estimatedNetMinor, 800_00);
  assert.ok(snap.assumptions.some((a) => /GST/i.test(a)));
});

test("formatInrMinor labels null Unavailable", () => {
  assert.equal(formatInrMinor(null), "Unavailable");
  assert.equal(formatInrMinor(0), "₹0.00");
});
