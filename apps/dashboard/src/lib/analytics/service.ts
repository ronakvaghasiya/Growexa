import {
  buildAgencyAnalytics,
  buildBrandAnalytics,
  buildCreatorAnalytics,
  buildRevenueAnalytics,
  evaluateAnalyticsGates,
  exportReportPdf,
  parseDateRange,
  runWeeklyReportJob,
  type DashboardSnapshot,
  type ReportSnapshot,
} from "@growexa/analytics";
import { isFeatureEnabled } from "../feature-flags";

/**
 * Dashboard analytics facade — scaffolding with fail-closed providers.
 * Never fabricates metrics when Supabase/live providers are unavailable.
 */
export function getAnalyticsGateBanner(): {
  enabled: boolean;
  reasons: string[];
  ga4Live: boolean;
  metaLive: boolean;
  emailLive: boolean;
} {
  const gates = evaluateAnalyticsGates();
  return {
    enabled: isFeatureEnabled("analyticsLive"),
    reasons: gates.reasons,
    ga4Live: gates.ga4LiveAllowed,
    metaLive: gates.metaInsightsLiveAllowed,
    emailLive: gates.reportEmailLiveAllowed,
  };
}

export function emptyCreatorSnapshot(organizationId: string, fromIso: string, toIso: string): DashboardSnapshot {
  const range = parseDateRange(fromIso, toIso);
  return buildCreatorAnalytics({ organizationId, range, automation: [] });
}

export function emptyBrandSnapshot(organizationId: string, fromIso: string, toIso: string): DashboardSnapshot {
  const range = parseDateRange(fromIso, toIso);
  return buildBrandAnalytics({
    organizationId,
    range,
    spendMinor: [],
    deliverables: [],
    estimatedReach: null,
  });
}

export function emptyAgencySnapshot(organizationId: string, fromIso: string, toIso: string): DashboardSnapshot {
  const range = parseDateRange(fromIso, toIso);
  return buildAgencyAnalytics({
    agencyOrganizationId: organizationId,
    range,
    grants: [],
    clientLeads: [],
  });
}

export function emptyRevenueMetrics(organizationId: string) {
  return buildRevenueAnalytics({
    organizationId,
    period: { fromMs: 0, toMs: Date.now() },
    lines: [],
  });
}

export function previewWeeklyReport(organizationId: string, timezone: string): ReportSnapshot | null {
  if (!isFeatureEnabled("analyticsLive")) return null;
  const result = runWeeklyReportJob({
    organizationId,
    timezone,
    nowMs: Date.now(),
    metrics: [
      {
        key: "placeholder_verified_zero",
        value: 0,
        unit: "count",
        provenance: "verified",
        source: "lead_crm",
        asOf: new Date().toISOString(),
      },
    ],
    sourceLabels: ["lead_crm"],
    completedPeriodKeys: new Set(),
  });
  if (!result.ok) return null;
  return result.snapshot;
}

export function pdfForSnapshot(snapshot: ReportSnapshot, organizationId: string) {
  return exportReportPdf(snapshot, organizationId);
}
