import type { LeadStatus } from "./lead-status";

/**
 * Metric definitions (SCRUM-148):
 * - lead_count: number of leads created in range (by created_at)
 * - by_source: counts grouped by source (null → "unknown")
 * - by_status: counts grouped by status
 * - conversion_rate: won / (won + lost) in range; null when denominator 0
 * - median_first_response_hours: median hours from created_at → contacted_at
 *   when contacted_at present; null when no samples
 */

export type LeadAnalyticsRow = {
  status: LeadStatus | string;
  source: string | null;
  created_at: string;
  contacted_at: string | null;
};

export type LeadAnalytics = {
  leadCount: number;
  bySource: Record<string, number>;
  byStatus: Record<string, number>;
  conversionRate: number | null;
  medianFirstResponseHours: number | null;
};

function inRange(iso: string, from?: Date, to?: Date): boolean {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  if (from && t < from.getTime()) return false;
  if (to && t > to.getTime()) return false;
  return true;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2;
  }
  return sorted[mid]!;
}

export function aggregateLeadAnalytics(
  rows: LeadAnalyticsRow[],
  range?: { from?: Date; to?: Date },
): LeadAnalytics {
  const filtered = rows.filter((r) => inRange(r.created_at, range?.from, range?.to));
  const bySource: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  let won = 0;
  let lost = 0;
  const responseHours: number[] = [];

  for (const row of filtered) {
    const source = row.source?.trim() || "unknown";
    bySource[source] = (bySource[source] ?? 0) + 1;
    const status = String(row.status || "unknown");
    byStatus[status] = (byStatus[status] ?? 0) + 1;
    if (status === "won") won += 1;
    if (status === "lost") lost += 1;
    if (row.contacted_at) {
      const created = new Date(row.created_at).getTime();
      const contacted = new Date(row.contacted_at).getTime();
      if (!Number.isNaN(created) && !Number.isNaN(contacted) && contacted >= created) {
        responseHours.push((contacted - created) / (1000 * 60 * 60));
      }
    }
  }

  const denom = won + lost;
  return {
    leadCount: filtered.length,
    bySource,
    byStatus,
    conversionRate: denom === 0 ? null : won / denom,
    medianFirstResponseHours: median(responseHours),
  };
}
