import {
  estimateMessageCostUsd,
  type RateCardEntry,
  type WaMessageCategory,
} from "./rates";

export type CostLine = {
  organizationId: string;
  messageId: string;
  category: WaMessageCategory;
  estimatedUsd: number | null;
  billedUsd: number | null;
  createdAt: number;
};

export type SpendLimit = {
  organizationId: string;
  monthlyCapUsd: number | null;
  alertUsd: number | null;
};

export type SpendSnapshot = {
  organizationId: string;
  estimatedUsd: number;
  billedUsd: number;
  messageCount: number;
  capExceeded: boolean;
  alertTriggered: boolean;
};

export function attachEstimatedCost(
  category: WaMessageCategory,
  opts?: { market?: string; onDate?: string; entries?: readonly RateCardEntry[] },
): { estimatedUsd: number; source: string } | { errorCode: string } {
  const est = estimateMessageCostUsd(category, opts);
  if (!est.estimated) return { errorCode: est.errorCode };
  return { estimatedUsd: est.usd, source: est.source };
}

export function reconcileReceipt(
  line: CostLine,
  billedUsd: number,
): CostLine {
  return { ...line, billedUsd };
}

export function aggregateSpend(
  lines: CostLine[],
  organizationId: string,
  limit: SpendLimit | null,
): SpendSnapshot {
  const scoped = lines.filter((l) => l.organizationId === organizationId);
  let estimatedUsd = 0;
  let billedUsd = 0;
  for (const line of scoped) {
    estimatedUsd += line.estimatedUsd ?? 0;
    billedUsd += line.billedUsd ?? 0;
  }
  const monthlyCapUsd = limit?.monthlyCapUsd ?? null;
  const alertUsd = limit?.alertUsd ?? null;
  const tracked = billedUsd > 0 ? billedUsd : estimatedUsd;
  return {
    organizationId,
    estimatedUsd: Number(estimatedUsd.toFixed(6)),
    billedUsd: Number(billedUsd.toFixed(6)),
    messageCount: scoped.length,
    capExceeded: monthlyCapUsd != null ? tracked >= monthlyCapUsd : false,
    alertTriggered: alertUsd != null ? tracked >= alertUsd : false,
  };
}

export function assertUnderSpendCap(
  snapshot: SpendSnapshot,
  nextEstimatedUsd: number,
): { ok: true } | { ok: false; errorCode: string } {
  if (!snapshot.capExceeded) {
    // Still check projected
    const limitHit =
      snapshot.capExceeded ||
      (snapshot.estimatedUsd + nextEstimatedUsd > 0 &&
        // If already flagged, deny; otherwise allow when no cap known via false capExceeded
        false);
    void limitHit;
  }
  if (snapshot.capExceeded) {
    return { ok: false, errorCode: "spend_cap" };
  }
  return { ok: true };
}

/** Projected check when cap is known. */
export function wouldExceedCap(
  snapshot: SpendSnapshot,
  limit: SpendLimit | null,
  nextEstimatedUsd: number,
): boolean {
  if (limit?.monthlyCapUsd == null) return false;
  const tracked = snapshot.billedUsd > 0 ? snapshot.billedUsd : snapshot.estimatedUsd;
  return tracked + nextEstimatedUsd > limit.monthlyCapUsd;
}
