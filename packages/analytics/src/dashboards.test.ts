import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAgencyAnalytics,
  buildBrandAnalytics,
  buildCreatorAnalytics,
  parseDateRange,
} from "./dashboards";

const org = "11111111-1111-4111-8111-111111111111";
const client = "33333333-3333-4333-8333-333333333333";
const other = "44444444-4444-4444-8444-444444444444";
const range = { fromMs: Date.parse("2026-03-01T00:00:00Z"), toMs: Date.parse("2026-03-31T23:59:59Z") };

test("creator dashboard uses verified automation only", () => {
  const snap = buildCreatorAnalytics({
    organizationId: org,
    range,
    automation: [
      { organizationId: org, occurredAtMs: Date.parse("2026-03-10T12:00:00Z"), outcome: "delivered" },
      { organizationId: org, occurredAtMs: Date.parse("2026-03-11T12:00:00Z"), outcome: "failed" },
    ],
  });
  const delivered = snap.metrics.find((m) => m.key === "automation_delivered");
  assert.equal(delivered?.value, 1);
  assert.equal(delivered?.provenance, "verified");
  const reach = snap.metrics.find((m) => m.key === "reach_impressions");
  assert.equal(reach?.value, null);
  assert.equal(reach?.provenance, "unavailable");
});

test("brand spend reconciles and labels estimates", () => {
  const snap = buildBrandAnalytics({
    organizationId: org,
    range,
    spendMinor: [
      { organizationId: org, occurredAtMs: Date.parse("2026-03-05T00:00:00Z"), amountMinor: 50000, currency: "INR" },
      { organizationId: org, occurredAtMs: Date.parse("2026-03-06T00:00:00Z"), amountMinor: 25000, currency: "INR" },
    ],
    deliverables: [{ organizationId: org, completedAtMs: Date.parse("2026-03-07T00:00:00Z") }],
    estimatedReach: 1200,
  });
  assert.equal(snap.metrics.find((m) => m.key === "campaign_spend_minor")?.value, 75000);
  assert.equal(snap.metrics.find((m) => m.key === "estimated_reach")?.provenance, "estimated");
});

test("agency excludes clients without grants", () => {
  const snap = buildAgencyAnalytics({
    agencyOrganizationId: org,
    range,
    grants: [{ agencyOrganizationId: org, clientOrganizationId: client }],
    clientLeads: [
      { organizationId: client, createdAtMs: Date.parse("2026-03-08T00:00:00Z"), status: "won" },
      { organizationId: other, createdAtMs: Date.parse("2026-03-08T00:00:00Z"), status: "won" },
      { organizationId: client, createdAtMs: Date.parse("2026-03-09T00:00:00Z"), status: "lost" },
    ],
  });
  assert.equal(snap.metrics.find((m) => m.key === "client_leads")?.value, 2);
  assert.equal(snap.metrics.find((m) => m.key === "client_conversion_rate")?.value, 0.5);
  assert.equal(snap.metrics.find((m) => m.key === "authorized_clients")?.value, 1);
});

test("parseDateRange validates", () => {
  assert.throws(() => parseDateRange("2026-03-10", "2026-03-01"), /invalid_date_range/);
  const r = parseDateRange("2026-03-01T00:00:00Z", "2026-03-10T00:00:00Z");
  assert.ok(r.toMs > r.fromMs);
});
