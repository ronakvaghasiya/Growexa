import type { MetricValue } from "./types";

export type LedgerLine = {
  organizationId: string;
  occurredAtMs: number;
  /** Recognized platform revenue in minor units */
  recognizedRevenueMinor: number;
  /** Pass-through payouts (creator, marketplace) — excluded from platform MRR */
  passThroughMinor: number;
  costMinor: number;
  currency: string;
  kind: "subscription" | "one_time" | "refund" | "pass_through";
};

export type RevenuePeriod = {
  fromMs: number;
  toMs: number;
};

export type RevenueRollup = {
  organizationId: string;
  currency: string;
  recognizedRevenueMinor: number;
  costsMinor: number;
  passThroughExcludedMinor: number;
  subscriptionRevenueMinor: number;
  metrics: MetricValue[];
};

/**
 * Aggregate recognized revenue from verified ledgers — never invent GMV.
 * Pass-through amounts are excluded from recognized totals.
 */
export function buildRevenueAnalytics(input: {
  organizationId: string;
  period: RevenuePeriod;
  lines: LedgerLine[];
  now?: Date;
}): RevenueRollup {
  void input.now;
  const scoped = input.lines.filter(
    (l) =>
      l.organizationId === input.organizationId &&
      l.occurredAtMs >= input.period.fromMs &&
      l.occurredAtMs <= input.period.toMs,
  );

  // Deny other orgs silently by exclusion — callers must not mix tenants
  for (const line of input.lines) {
    if (line.organizationId !== input.organizationId) continue;
  }

  const currencies = new Set(scoped.map((l) => l.currency));
  if (currencies.size > 1) throw new Error("currency_mismatch");
  const currency = scoped[0]?.currency ?? "INR";

  let recognized = 0;
  let costs = 0;
  let passThrough = 0;
  let subscription = 0;

  for (const line of scoped) {
    passThrough += line.passThroughMinor;
    costs += line.costMinor;
    if (line.kind === "pass_through") continue;
    recognized += line.recognizedRevenueMinor;
    if (line.kind === "subscription") subscription += line.recognizedRevenueMinor;
    if (line.kind === "refund") recognized -= Math.abs(line.recognizedRevenueMinor);
  }

  const asOf =
    scoped.length > 0
      ? new Date(Math.max(...scoped.map((l) => l.occurredAtMs))).toISOString()
      : null;

  const metrics: MetricValue[] = [
    {
      key: "recognized_revenue_minor",
      value: recognized,
      unit: "minor_units",
      provenance: "verified",
      source: "billing_ledger",
      asOf,
    },
    {
      key: "costs_minor",
      value: costs,
      unit: "minor_units",
      provenance: "verified",
      source: "billing_ledger",
      asOf,
    },
    {
      key: "pass_through_excluded_minor",
      value: passThrough,
      unit: "minor_units",
      provenance: "verified",
      source: "billing_ledger",
      asOf,
    },
    {
      key: "subscription_revenue_minor",
      value: subscription,
      unit: "minor_units",
      provenance: "verified",
      source: "billing_ledger",
      asOf,
    },
    {
      key: "marketplace_gmv_estimate",
      value: null,
      unit: "minor_units",
      provenance: "unavailable",
      source: "marketplace",
      asOf: null,
    },
  ];

  return {
    organizationId: input.organizationId,
    currency,
    recognizedRevenueMinor: recognized,
    costsMinor: costs,
    passThroughExcludedMinor: passThrough,
    subscriptionRevenueMinor: subscription,
    metrics,
  };
}

export function reconcileRevenuePeriod(
  rollup: RevenueRollup,
  expectedRecognized: number,
): { ok: true } | { ok: false; error: string } {
  if (rollup.recognizedRevenueMinor !== expectedRecognized) {
    return { ok: false, error: "revenue_mismatch" };
  }
  return { ok: true };
}
