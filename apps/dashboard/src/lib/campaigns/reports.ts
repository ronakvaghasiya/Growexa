import type { CampaignMetricSource, CompletionReport } from "./types";

export function metricSourceLabel(source: CampaignMetricSource): string {
  if (source === "verified_provider") return "Verified provider";
  if (source === "admin") return "Admin verified";
  return "Self-reported (unverified)";
}

export function buildCompletionReport(input: {
  campaignId: string;
  organizationId: string;
  approvedDeliverablesCount: number;
  budgetSpentMinor?: number | null;
  feesMinor?: number | null;
  reach?: number | null;
  engagements?: number | null;
  metricSource?: CampaignMetricSource;
}): { ok: true; report: CompletionReport } | { ok: false; error: string } {
  if (
    !Number.isInteger(input.approvedDeliverablesCount) ||
    input.approvedDeliverablesCount < 0
  ) {
    return { ok: false, error: "invalid_deliverables_count" };
  }

  const budgetSpentMinor =
    input.budgetSpentMinor === undefined ? null : input.budgetSpentMinor;
  const feesMinor = input.feesMinor === undefined ? null : input.feesMinor;
  const reach = input.reach === undefined ? null : input.reach;
  const engagements = input.engagements === undefined ? null : input.engagements;

  for (const [key, value] of [
    ["budgetSpentMinor", budgetSpentMinor],
    ["feesMinor", feesMinor],
    ["reach", reach],
    ["engagements", engagements],
  ] as const) {
    if (value !== null && (!Number.isInteger(value) || value < 0)) {
      return { ok: false, error: `invalid_${key}` };
    }
  }

  const metricSource = input.metricSource ?? "self_reported";

  return {
    ok: true,
    report: {
      campaignId: input.campaignId,
      organizationId: input.organizationId,
      approvedDeliverablesCount: input.approvedDeliverablesCount,
      budgetSpentMinor,
      feesMinor,
      reach,
      engagements,
      metricSource,
      metricSourceLabel: metricSourceLabel(metricSource),
    },
  };
}

export function filterReportsForTenant(input: {
  reports: CompletionReport[];
  organizationId: string;
}): CompletionReport[] {
  return input.reports.filter((r) => r.organizationId === input.organizationId);
}

export function canExportReport(input: {
  orgRole: "owner" | "admin" | "member";
  lifecycleStatus: string;
}): boolean {
  if (input.orgRole === "member") return false;
  return input.lifecycleStatus === "completed" || input.lifecycleStatus === "active";
}
