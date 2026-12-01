import type { AutomationOutcome } from "./automation";

export type AnalyticsEvent = {
  organizationId: string;
  igAccountId: string | null;
  ruleId: string | null;
  outcome: AutomationOutcome["outcome"];
  messageType: string;
  createdAt: number;
};

export type AnalyticsRollup = {
  organizationId: string;
  byRule: Record<
    string,
    { eligible: number; delivered: number; failed: number; denied: number; skipped: number; deduped: number }
  >;
  byAccount: Record<
    string,
    { eligible: number; delivered: number; failed: number; denied: number; skipped: number; deduped: number }
  >;
  totals: {
    eligible: number;
    delivered: number;
    failed: number;
    denied: number;
    skipped: number;
    deduped: number;
  };
};

function emptyBucket() {
  return { eligible: 0, delivered: 0, failed: 0, denied: 0, skipped: 0, deduped: 0 };
}

function bump(
  bucket: ReturnType<typeof emptyBucket>,
  outcome: AnalyticsEvent["outcome"],
) {
  if (outcome in bucket) {
    bucket[outcome as keyof typeof bucket] += 1;
  }
}

/** Aggregate only from persisted automation events — no invented reach/impressions. */
export function aggregateAutomationAnalytics(
  organizationId: string,
  events: AnalyticsEvent[],
): AnalyticsRollup {
  const scoped = events.filter((e) => e.organizationId === organizationId);
  const byRule: AnalyticsRollup["byRule"] = {};
  const byAccount: AnalyticsRollup["byAccount"] = {};
  const totals = emptyBucket();

  for (const event of scoped) {
    bump(totals, event.outcome);
    const ruleKey = event.ruleId ?? "_none";
    byRule[ruleKey] ??= emptyBucket();
    bump(byRule[ruleKey]!, event.outcome);
    const accountKey = event.igAccountId ?? "_none";
    byAccount[accountKey] ??= emptyBucket();
    bump(byAccount[accountKey]!, event.outcome);
  }

  return { organizationId, byRule, byAccount, totals };
}

export function reconcileCounts(
  events: AnalyticsEvent[],
  organizationId: string,
): { ok: true; total: number } | { ok: false; error: string } {
  const rollup = aggregateAutomationAnalytics(organizationId, events);
  const sum =
    rollup.totals.eligible +
    rollup.totals.delivered +
    rollup.totals.failed +
    rollup.totals.denied +
    rollup.totals.skipped +
    rollup.totals.deduped;
  const scoped = events.filter((e) => e.organizationId === organizationId).length;
  if (sum !== scoped) {
    return { ok: false, error: "rollup_mismatch" };
  }
  return { ok: true, total: sum };
}
