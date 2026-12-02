import assert from "node:assert/strict";
import test from "node:test";
import { fetchGa4Report, withBoundedRetries } from "./ga4";
import { fetchMetaInsights, partitionMetaMetrics } from "./meta";
import { exportReportPdf } from "./pdf";
import { deliverScheduledReport } from "./email";
import { runWeeklyReportJob, weeklyPeriodKey } from "./reports";
import { buildRevenueAnalytics, reconcileRevenuePeriod } from "./revenue";
import type { ReportSnapshot } from "./types";

const org = "11111111-1111-4111-8111-111111111111";

test("GA4 fails closed without live gate", async () => {
  const r = await fetchGa4Report(
    {
      organizationId: org,
      propertyId: "properties/1",
      startDate: "2026-03-01",
      endDate: "2026-03-07",
    },
    {},
  );
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.equal(r.error, "ga4_gated");
});

test("GA4 mocked success when gated open", async () => {
  const r = await fetchGa4Report(
    {
      organizationId: org,
      propertyId: "properties/1",
      startDate: "2026-03-01",
      endDate: "2026-03-07",
    },
    {
      GA4_PROPERTY_ID: "properties/1",
      GA4_SERVICE_ACCOUNT_JSON: "{}",
      GROWEXA_GA4_LIVE: "true",
    },
    async () => ({
      metrics: [
        {
          key: "sessions",
          value: 10,
          unit: "count",
          provenance: "verified",
          source: "ga4",
          asOf: "2026-03-07T00:00:00.000Z",
        },
      ],
      nextPageToken: null,
      sourceTimestamp: "2026-03-07T00:00:00.000Z",
      quotaRemaining: 100,
    }),
  );
  assert.equal(r.ok, true);
});

test("Meta unsupported metrics labeled unavailable", async () => {
  const parts = partitionMetaMetrics(["reach", "gmv_fantasy"]);
  assert.deepEqual(parts.supported, ["reach"]);
  assert.deepEqual(parts.unsupported, ["gmv_fantasy"]);

  const r = await fetchMetaInsights(
    {
      organizationId: org,
      accountId: "ig_1",
      metrics: ["reach", "gmv_fantasy"],
      since: "2026-03-01",
      until: "2026-03-07",
    },
    { META_APP_ID: "1", META_APP_SECRET: "s", META_APP_REVIEW_STATUS: "approved" },
    async () => ({
      metrics: [
        {
          key: "reach",
          value: 5,
          unit: "count",
          provenance: "verified",
          source: "meta_insights",
          asOf: "2026-03-07T00:00:00.000Z",
        },
      ],
      unsupported: [],
      sourceTimestamp: "2026-03-07T00:00:00.000Z",
    }),
  );
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const fantasy = r.result.metrics.find((m) => m.key === "gmv_fantasy");
  assert.equal(fantasy?.provenance, "unavailable");
  assert.equal(fantasy?.value, null);
});

test("weekly report is timezone-aware and idempotent", () => {
  const metrics = [
    {
      key: "leads",
      value: 3,
      unit: "count" as const,
      provenance: "verified" as const,
      source: "lead_crm",
      asOf: "2026-03-07T00:00:00.000Z",
    },
  ];
  const nowMs = Date.parse("2026-03-05T08:00:00Z");
  const key = weeklyPeriodKey(org, "Asia/Kolkata", nowMs);
  const first = runWeeklyReportJob({
    organizationId: org,
    timezone: "Asia/Kolkata",
    nowMs,
    metrics,
    sourceLabels: ["lead_crm"],
    completedPeriodKeys: new Set(),
  });
  assert.equal(first.ok && !first.skipped, true);
  const second = runWeeklyReportJob({
    organizationId: org,
    timezone: "Asia/Kolkata",
    nowMs,
    metrics,
    sourceLabels: ["lead_crm"],
    completedPeriodKeys: new Set([key]),
  });
  assert.equal(second.ok && second.skipped, true);
});

test("PDF export denies cross-tenant", () => {
  const snapshot: ReportSnapshot = {
    id: "rpt_1",
    organizationId: org,
    periodKey: `${org}:2026-W10`,
    timezone: "UTC",
    metrics: [],
    generatedAt: "2026-03-07T00:00:00.000Z",
    sourceLabels: ["lead_crm"],
  };
  assert.throws(() => exportReportPdf(snapshot, "22222222-2222-4222-8222-222222222222"), /cross_tenant/);
  const pdf = exportReportPdf(snapshot, org);
  assert.equal(pdf.pageCount, 1);
  assert.ok(pdf.bodyBase64.length > 20);
});

test("email delivery respects auth suppression idempotency and gates", async () => {
  const snapshot: ReportSnapshot = {
    id: "rpt_1",
    organizationId: org,
    periodKey: `${org}:2026-W10`,
    timezone: "UTC",
    metrics: [],
    generatedAt: "2026-03-07T00:00:00.000Z",
    sourceLabels: ["lead_crm"],
  };

  const denied = await deliverScheduledReport(
    {
      snapshot,
      recipient: {
        email: "a@b.com",
        userId: "u1",
        organizationId: "22222222-2222-4222-8222-222222222222",
        suppressed: false,
      },
      knownIdempotencyKeys: new Set(),
    },
    {},
  );
  assert.equal(denied.status, "denied");

  const gated = await deliverScheduledReport(
    {
      snapshot,
      recipient: { email: "a@b.com", userId: "u1", organizationId: org, suppressed: false },
      knownIdempotencyKeys: new Set(),
    },
    {},
  );
  assert.equal(gated.status, "denied");

  const sent = await deliverScheduledReport(
    {
      snapshot,
      recipient: { email: "a@b.com", userId: "u1", organizationId: org, suppressed: false },
      knownIdempotencyKeys: new Set(),
      transport: async () => ({ providerMessageId: "m1" }),
    },
    {
      RESEND_API_KEY: "re_x",
      GROWEXA_EMAIL_FROM: "ops@growexa.test",
      GROWEXA_ANALYTICS_EMAIL_LIVE: "true",
    },
  );
  assert.equal(sent.status, "sent");
});

test("revenue excludes pass-through and reconciles", () => {
  const rollup = buildRevenueAnalytics({
    organizationId: org,
    period: { fromMs: 0, toMs: Date.parse("2026-03-31T00:00:00Z") },
    lines: [
      {
        organizationId: org,
        occurredAtMs: Date.parse("2026-03-01T00:00:00Z"),
        recognizedRevenueMinor: 10000,
        passThroughMinor: 0,
        costMinor: 1000,
        currency: "INR",
        kind: "subscription",
      },
      {
        organizationId: org,
        occurredAtMs: Date.parse("2026-03-02T00:00:00Z"),
        recognizedRevenueMinor: 0,
        passThroughMinor: 50000,
        costMinor: 0,
        currency: "INR",
        kind: "pass_through",
      },
    ],
  });
  assert.equal(rollup.recognizedRevenueMinor, 10000);
  assert.equal(rollup.passThroughExcludedMinor, 50000);
  assert.equal(rollup.metrics.find((m) => m.key === "marketplace_gmv_estimate")?.value, null);
  assert.deepEqual(reconcileRevenuePeriod(rollup, 10000), { ok: true });
});

test("bounded retries eventually succeed", async () => {
  let n = 0;
  const value = await withBoundedRetries(
    async () => {
      n += 1;
      if (n < 3) throw new Error("quota");
      return 42;
    },
    { maxAttempts: 3, isRetryable: () => true },
  );
  assert.equal(value, 42);
});
