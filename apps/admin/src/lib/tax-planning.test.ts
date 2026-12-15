import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTaxPlanningSnapshot, taxPlanningToCsv } from "./tax-planning";

test("collected GST zeros stay verified; filings unavailable", () => {
  const snap = buildTaxPlanningSnapshot({
    periodLabel: "YTD",
    from: "2026-01-01",
    to: "2026-12-15",
    collectedGstMinor: 0,
    taxableBaseMinor: 0,
    paidInvoiceCount: 0,
    billingProfilesWithGstin: 0,
    caApprovedProfiles: 0,
    eligibleInputCreditsMinor: null,
  });
  assert.equal(snap.filingStatus, "unavailable");
  const gst = snap.lines.find((l) => l.key === "collected_gst");
  const credits = snap.lines.find((l) => l.key === "input_credits");
  const income = snap.lines.find((l) => l.key === "income_tax_estimate");
  assert.equal(gst?.valueMinor, 0);
  assert.equal(gst?.provenance, "verified");
  assert.equal(credits?.provenance, "unavailable");
  assert.equal(income?.valueMinor, null);
  assert.ok(snap.assumptions.some((a) => /B-GST-1/i.test(a)));
});

test("estimated reserve equals collected when credits Unavailable", () => {
  const snap = buildTaxPlanningSnapshot({
    periodLabel: "Q1",
    from: "2026-01-01",
    to: "2026-03-31",
    collectedGstMinor: 18_000,
    taxableBaseMinor: 100_000,
    paidInvoiceCount: 1,
    billingProfilesWithGstin: 1,
    caApprovedProfiles: 0,
    eligibleInputCreditsMinor: null,
  });
  const reserve = snap.lines.find((l) => l.key === "estimated_reserve");
  assert.equal(reserve?.valueMinor, 18_000);
  assert.equal(reserve?.provenance, "derived");
});

test("CSV export marks planning not a return", () => {
  const snap = buildTaxPlanningSnapshot({
    periodLabel: "YTD",
    from: "2026-01-01",
    to: "2026-12-15",
    collectedGstMinor: 100,
    taxableBaseMinor: 1000,
    paidInvoiceCount: 1,
    billingProfilesWithGstin: 0,
    caApprovedProfiles: 0,
    eligibleInputCreditsMinor: null,
  });
  const csv = taxPlanningToCsv(snap);
  assert.match(csv, /filing_status,unavailable/);
  assert.match(csv, /Not a GST return/);
  assert.match(csv, /collected_gst/);
});
