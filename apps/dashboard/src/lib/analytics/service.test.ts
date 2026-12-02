import assert from "node:assert/strict";
import test from "node:test";
import {
  emptyAgencySnapshot,
  emptyBrandSnapshot,
  emptyCreatorSnapshot,
  emptyRevenueMetrics,
  getAnalyticsGateBanner,
  pdfForSnapshot,
  previewWeeklyReport,
} from "./service";

const org = "11111111-1111-4111-8111-111111111111";

test("gate banner fail-closed without provider env", () => {
  const banner = getAnalyticsGateBanner();
  assert.equal(banner.enabled, true);
  assert.equal(banner.ga4Live, false);
  assert.equal(banner.metaLive, false);
  assert.equal(banner.emailLive, false);
  assert.ok(banner.reasons.length > 0);
});

test("empty snapshots never invent reach/GMV", () => {
  const creator = emptyCreatorSnapshot(org, "2026-03-01T00:00:00.000Z", "2026-03-31T00:00:00.000Z");
  assert.equal(creator.metrics.find((m) => m.key === "reach_impressions")?.value, null);
  const brand = emptyBrandSnapshot(org, "2026-03-01T00:00:00.000Z", "2026-03-31T00:00:00.000Z");
  assert.equal(brand.metrics.find((m) => m.key === "campaign_spend_minor")?.value, 0);
  const agency = emptyAgencySnapshot(org, "2026-03-01T00:00:00.000Z", "2026-03-31T00:00:00.000Z");
  assert.equal(agency.metrics.find((m) => m.key === "authorized_clients")?.value, 0);
  const rev = emptyRevenueMetrics(org);
  assert.equal(rev.metrics.find((m) => m.key === "marketplace_gmv_estimate")?.value, null);
});

test("weekly preview + pdf when analyticsLive", () => {
  const snap = previewWeeklyReport(org, "UTC");
  assert.ok(snap);
  const pdf = pdfForSnapshot(snap!, org);
  assert.equal(pdf.pageCount, 1);
});
