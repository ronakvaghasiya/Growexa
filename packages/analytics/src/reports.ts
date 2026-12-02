import type { MetricValue, ReportSnapshot } from "./types";

export type WeeklyReportJobInput = {
  organizationId: string;
  timezone: string;
  /** Instant the scheduler fired (UTC) */
  nowMs: number;
  metrics: MetricValue[];
  sourceLabels: string[];
  /** Previously completed period keys for this org */
  completedPeriodKeys: ReadonlySet<string>;
};

export type WeeklyReportJobResult =
  | { ok: true; snapshot: ReportSnapshot; skipped: false }
  | { ok: true; snapshot: ReportSnapshot; skipped: true; reason: "already_completed" }
  | { ok: false; error: string };

/**
 * ISO week period key in tenant timezone — idempotent job identity.
 * Format: `{orgId}:{yyyy}-W{ww}` using local calendar of `timezone` via Intl.
 */
export function weeklyPeriodKey(organizationId: string, timezone: string, nowMs: number): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(nowMs));
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  if (!year || !month || !day) throw new Error("invalid_timezone");

  // Approximate ISO week from local Y-M-D (UTC noon of that local date)
  const utcNoon = Date.UTC(year, month - 1, day, 12, 0, 0);
  const d = new Date(utcNoon);
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  const isoYear = d.getUTCFullYear();
  return `${organizationId}:${isoYear}-W${String(week).padStart(2, "0")}`;
}

/** Refuse fabricated metrics — every value must declare provenance. */
export function assertNoFabricatedMetrics(metrics: MetricValue[]): void {
  for (const m of metrics) {
    if (m.value != null && m.provenance !== "verified" && m.provenance !== "estimated") {
      throw new Error("fabricated_or_unlabeled_metric");
    }
    if (m.provenance === "unavailable" && m.value != null) {
      throw new Error("unavailable_metric_has_value");
    }
  }
}

export function runWeeklyReportJob(input: WeeklyReportJobInput): WeeklyReportJobResult {
  try {
    assertNoFabricatedMetrics(input.metrics);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "invalid_metrics" };
  }

  let periodKey: string;
  try {
    periodKey = weeklyPeriodKey(input.organizationId, input.timezone, input.nowMs);
  } catch {
    return { ok: false, error: "invalid_timezone" };
  }

  const snapshot: ReportSnapshot = {
    id: `rpt_${periodKey.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
    organizationId: input.organizationId,
    periodKey,
    timezone: input.timezone,
    metrics: input.metrics,
    generatedAt: new Date(input.nowMs).toISOString(),
    sourceLabels: input.sourceLabels,
  };

  if (input.completedPeriodKeys.has(periodKey)) {
    return { ok: true, snapshot, skipped: true, reason: "already_completed" };
  }

  return { ok: true, snapshot, skipped: false };
}
