import type { DashboardSnapshot, DateRange, MetricValue } from "./types";
import { assertSameTenant } from "./ingest";

export type LeadMetricRow = {
  organizationId: string;
  createdAtMs: number;
  status: "new" | "contacted" | "qualified" | "won" | "lost" | string;
  source?: string | null;
};

export type AutomationMetricRow = {
  organizationId: string;
  occurredAtMs: number;
  outcome: "delivered" | "failed" | "denied" | "skipped" | "deduped" | "eligible" | string;
};

export type ClientGrant = {
  agencyOrganizationId: string;
  clientOrganizationId: string;
};

function inRange(ms: number, range: DateRange): boolean {
  return ms >= range.fromMs && ms <= range.toMs;
}

function metric(
  key: string,
  value: number | null,
  unit: MetricValue["unit"],
  provenance: MetricValue["provenance"],
  source: string,
  asOf: string | null,
): MetricValue {
  return { key, value, unit, provenance, source, asOf };
}

function freshest(asOfList: (string | null)[]): number | null {
  const times = asOfList.filter(Boolean).map((s) => new Date(s!).getTime());
  if (times.length === 0) return null;
  return Math.max(...times);
}

/** Creator: campaign/automation aggregates only from authorized org rows — no fabricated reach. */
export function buildCreatorAnalytics(input: {
  organizationId: string;
  range: DateRange;
  automation: AutomationMetricRow[];
  now?: Date;
}): DashboardSnapshot {
  const now = input.now ?? new Date();
  const scoped = input.automation.filter((r) => {
    assertSameTenant(input.organizationId, r.organizationId);
    return inRange(r.occurredAtMs, input.range);
  });

  const byOutcome: Record<string, number> = {};
  for (const row of scoped) {
    byOutcome[row.outcome] = (byOutcome[row.outcome] ?? 0) + 1;
  }
  const delivered = byOutcome.delivered ?? 0;
  const failed = byOutcome.failed ?? 0;
  const total = scoped.length;
  const asOf =
    scoped.length > 0
      ? new Date(Math.max(...scoped.map((r) => r.occurredAtMs))).toISOString()
      : null;

  const metrics: MetricValue[] = [
    metric("automation_events", total, "count", "verified", "automation_outcomes", asOf),
    metric("automation_delivered", delivered, "count", "verified", "automation_outcomes", asOf),
    metric("automation_failed", failed, "count", "verified", "automation_outcomes", asOf),
    metric(
      "reach_impressions",
      null,
      "count",
      "unavailable",
      "meta_insights",
      null,
    ),
  ];

  return {
    organizationId: input.organizationId,
    roleSurface: "creator",
    range: input.range,
    metrics,
    freshnessMs: freshest(metrics.map((m) => m.asOf)),
    generatedAt: now.toISOString(),
  };
}

/** Brand: spend/deliverables from verified ledger inputs only. */
export function buildBrandAnalytics(input: {
  organizationId: string;
  range: DateRange;
  spendMinor: Array<{ organizationId: string; occurredAtMs: number; amountMinor: number; currency: string }>;
  deliverables: Array<{ organizationId: string; completedAtMs: number }>;
  estimatedReach?: number | null;
  now?: Date;
}): DashboardSnapshot {
  const now = input.now ?? new Date();
  for (const row of input.spendMinor) assertSameTenant(input.organizationId, row.organizationId);
  for (const row of input.deliverables) assertSameTenant(input.organizationId, row.organizationId);

  const spend = input.spendMinor.filter((r) => inRange(r.occurredAtMs, input.range));
  const dels = input.deliverables.filter((r) => inRange(r.completedAtMs, input.range));
  const totalSpend = spend.reduce((acc, r) => acc + r.amountMinor, 0);
  const currencies = new Set(spend.map((r) => r.currency));
  if (currencies.size > 1) throw new Error("currency_mismatch");

  const spendAsOf =
    spend.length > 0 ? new Date(Math.max(...spend.map((r) => r.occurredAtMs))).toISOString() : null;
  const delAsOf =
    dels.length > 0 ? new Date(Math.max(...dels.map((r) => r.completedAtMs))).toISOString() : null;

  const metrics: MetricValue[] = [
    metric("campaign_spend_minor", totalSpend, "minor_units", "verified", "billing_ledger", spendAsOf),
    metric("deliverables_completed", dels.length, "count", "verified", "campaign_deliverables", delAsOf),
    metric(
      "estimated_reach",
      input.estimatedReach ?? null,
      "count",
      input.estimatedReach == null ? "unavailable" : "estimated",
      "self_reported",
      input.estimatedReach == null ? null : now.toISOString(),
    ),
  ];

  return {
    organizationId: input.organizationId,
    roleSurface: "brand",
    range: input.range,
    metrics,
    freshnessMs: freshest(metrics.map((m) => m.asOf)),
    generatedAt: now.toISOString(),
  };
}

/**
 * Agency: aggregate only clients with explicit grants — no cross-client leakage.
 */
export function buildAgencyAnalytics(input: {
  agencyOrganizationId: string;
  range: DateRange;
  grants: ClientGrant[];
  /** Lead rows keyed by client org */
  clientLeads: LeadMetricRow[];
  now?: Date;
}): DashboardSnapshot {
  const now = input.now ?? new Date();
  const allowed = new Set(
    input.grants
      .filter((g) => g.agencyOrganizationId === input.agencyOrganizationId)
      .map((g) => g.clientOrganizationId),
  );

  const scoped = input.clientLeads.filter((row) => {
    if (!allowed.has(row.organizationId)) return false;
    return inRange(row.createdAtMs, input.range);
  });

  // Negative: ensure denied clients never contribute
  for (const row of input.clientLeads) {
    if (!allowed.has(row.organizationId) && inRange(row.createdAtMs, input.range)) {
      // skipped intentionally
    }
  }

  let won = 0;
  let lost = 0;
  for (const row of scoped) {
    if (row.status === "won") won += 1;
    if (row.status === "lost") lost += 1;
  }
  const closed = won + lost;
  const conversion = closed === 0 ? null : won / closed;
  const asOf =
    scoped.length > 0 ? new Date(Math.max(...scoped.map((r) => r.createdAtMs))).toISOString() : null;

  const metrics: MetricValue[] = [
    metric("authorized_clients", allowed.size, "count", "verified", "client_grants", now.toISOString()),
    metric("client_leads", scoped.length, "count", "verified", "lead_crm", asOf),
    metric("client_conversion_rate", conversion, "ratio", "verified", "lead_crm", asOf),
  ];

  return {
    organizationId: input.agencyOrganizationId,
    roleSurface: "agency",
    range: input.range,
    metrics,
    freshnessMs: freshest(metrics.map((m) => m.asOf)),
    generatedAt: now.toISOString(),
  };
}

export function parseDateRange(fromIso: string, toIso: string): DateRange {
  const fromMs = Date.parse(fromIso);
  const toMs = Date.parse(toIso);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || toMs < fromMs) {
    throw new Error("invalid_date_range");
  }
  return { fromMs, toMs };
}
