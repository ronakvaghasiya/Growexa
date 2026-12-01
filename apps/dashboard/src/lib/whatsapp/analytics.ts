export type WaAnalyticsEvent = {
  organizationId: string;
  waAccountId: string | null;
  conversationId: string | null;
  outcome: "eligible" | "delivered" | "failed" | "denied" | "skipped" | "deduped" | "handover";
  messageType: string;
  estimatedCostUsd?: number | null;
  createdAt: number;
};

export type WaAnalyticsRollup = {
  organizationId: string;
  totals: {
    eligible: number;
    delivered: number;
    failed: number;
    denied: number;
    skipped: number;
    deduped: number;
    handover: number;
  };
  estimatedCostUsd: number;
  byAccount: Record<string, number>;
};

function emptyTotals(): WaAnalyticsRollup["totals"] {
  return {
    eligible: 0,
    delivered: 0,
    failed: 0,
    denied: 0,
    skipped: 0,
    deduped: 0,
    handover: 0,
  };
}

export function aggregateWhatsAppAnalytics(
  organizationId: string,
  events: WaAnalyticsEvent[],
): WaAnalyticsRollup {
  const scoped = events.filter((e) => e.organizationId === organizationId);
  const totals = emptyTotals();
  const byAccount: Record<string, number> = {};
  let estimatedCostUsd = 0;

  for (const event of scoped) {
    if (event.outcome in totals) {
      totals[event.outcome as keyof typeof totals] += 1;
    }
    const key = event.waAccountId ?? "_none";
    byAccount[key] = (byAccount[key] ?? 0) + 1;
    estimatedCostUsd += event.estimatedCostUsd ?? 0;
  }

  return {
    organizationId,
    totals,
    estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
    byAccount,
  };
}

export function reconcileAnalyticsCounts(
  events: WaAnalyticsEvent[],
  organizationId: string,
): { ok: true; total: number } | { ok: false; error: string } {
  const rollup = aggregateWhatsAppAnalytics(organizationId, events);
  const sum = Object.values(rollup.totals).reduce((a, b) => a + b, 0);
  const scoped = events.filter((e) => e.organizationId === organizationId).length;
  if (sum !== scoped) return { ok: false, error: "rollup_mismatch" };
  return { ok: true, total: sum };
}
