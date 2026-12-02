import assert from "node:assert/strict";
import test from "node:test";
import { buildCommercialReadinessMetrics } from "./commercial";

test("empty tables yield verified zeros; missing ledgers unavailable", () => {
  const lines = buildCommercialReadinessMetrics({
    profilesCount: 0,
    onboardedCount: 0,
    organizationsCount: 0,
    subscriptionsCount: 0,
    subscriptionRevenueMinor: 0,
    agencyRevenueMinor: null,
    marketplaceFeesMinor: 0,
    apiCostMinor: null,
    grossMinor: null,
    netMinor: null,
    asOf: "2026-12-02T00:00:00.000Z",
  });

  const byKey = Object.fromEntries(lines.map((l) => [l.key, l]));
  assert.equal(byKey.acquisition_profiles.value, 0);
  assert.equal(byKey.acquisition_profiles.provenance, "verified");
  assert.equal(byKey.subscription_revenue_minor.value, 0);
  assert.equal(byKey.agency_revenue_minor.value, null);
  assert.equal(byKey.agency_revenue_minor.provenance, "unavailable");
  assert.equal(byKey.api_cost_minor.provenance, "unavailable");
  assert.equal(byKey.gross_minor.provenance, "unavailable");
  assert.equal(byKey.net_minor.provenance, "unavailable");
  assert.equal(byKey.conversion_onboard_rate.value, null);
  assert.equal(byKey.conversion_onboard_rate.provenance, "unavailable");
});

test("conversion ratio from real counts only", () => {
  const lines = buildCommercialReadinessMetrics({
    profilesCount: 4,
    onboardedCount: 2,
    organizationsCount: 2,
    subscriptionsCount: 0,
    subscriptionRevenueMinor: 0,
    agencyRevenueMinor: null,
    marketplaceFeesMinor: 0,
    apiCostMinor: null,
    grossMinor: null,
    netMinor: null,
  });
  const conv = lines.find((l) => l.key === "conversion_onboard_rate");
  assert.equal(conv?.value, 0.5);
  assert.equal(conv?.provenance, "verified");
});
