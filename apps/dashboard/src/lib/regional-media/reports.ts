import type { CampaignReportRow, RegionalMediaMetricSource } from "./types";

export type ReportDraftInput = {
  metricKey: string;
  metricValue?: number | null;
  source?: RegionalMediaMetricSource;
  notes?: string | null;
};

export type ReportValidationResult =
  | {
      ok: true;
      value: {
        metricKey: string;
        metricValue: number | null;
        source: RegionalMediaMetricSource;
        notes: string | null;
      };
    }
  | { ok: false; error: string };

/**
 * Campaign reports — verified vs self-reported labeled; no fabricated reach.
 * Missing metrics stay null (distinct from zero).
 */
export function validateReportDraft(input: ReportDraftInput): ReportValidationResult {
  if (typeof input.metricKey !== "string") return { ok: false, error: "invalid_metric_key" };
  const metricKey = input.metricKey.trim();
  if (metricKey.length < 1 || metricKey.length > 64) {
    return { ok: false, error: "invalid_metric_key" };
  }

  let metricValue: number | null = null;
  if (input.metricValue !== undefined && input.metricValue !== null) {
    if (!Number.isInteger(input.metricValue) || input.metricValue < 0) {
      return { ok: false, error: "invalid_metric_value" };
    }
    metricValue = input.metricValue;
  }

  const source = input.source ?? "self_reported";
  if (!["self_reported", "verified_provider", "admin"].includes(source)) {
    return { ok: false, error: "invalid_source" };
  }

  let notes: string | null = null;
  if (input.notes !== undefined && input.notes !== null && input.notes !== "") {
    if (typeof input.notes !== "string" || input.notes.trim().length > 2000) {
      return { ok: false, error: "invalid_notes" };
    }
    notes = input.notes.trim();
  }

  return {
    ok: true,
    value: { metricKey, metricValue, source, notes },
  };
}

export function filterReportsForTenant(input: {
  rows: CampaignReportRow[];
  organizationId: string;
}): CampaignReportRow[] {
  return input.rows.filter((r) => r.organizationId === input.organizationId);
}

/** Label source for UI — never treat self_reported as verified. */
export function reportSourceLabel(source: RegionalMediaMetricSource): string {
  if (source === "verified_provider" || source === "admin") return "verified";
  return "self_reported";
}
