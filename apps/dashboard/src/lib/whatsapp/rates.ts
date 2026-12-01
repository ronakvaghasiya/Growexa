/**
 * Configurable dated WhatsApp rate card — COMPLIANCE.md / COST_MODEL.md anchors.
 * Estimated only until provider receipts reconcile billed amounts.
 */

export type WaMessageCategory = "marketing" | "utility" | "authentication" | "service";

export type RateCardEntry = {
  market: string;
  category: WaMessageCategory;
  usdPerMessage: number;
  effectiveFrom: string; // YYYY-MM-DD
  source: string;
};

/** India list rates from Meta public card (2026-10-01) — confirm before billing. */
export const DEFAULT_IN_RATES: readonly RateCardEntry[] = [
  {
    market: "IN",
    category: "marketing",
    usdPerMessage: 0.0118,
    effectiveFrom: "2026-10-01",
    source: "meta_public_card_2026-10-01",
  },
  {
    market: "IN",
    category: "utility",
    usdPerMessage: 0.0014,
    effectiveFrom: "2026-10-01",
    source: "meta_public_card_2026-10-01",
  },
  {
    market: "IN",
    category: "authentication",
    usdPerMessage: 0.0014,
    effectiveFrom: "2026-10-01",
    source: "meta_public_card_2026-10-01",
  },
  {
    market: "IN",
    category: "service",
    usdPerMessage: 0.0014,
    effectiveFrom: "2026-10-01",
    source: "meta_public_card_2026-10-01",
  },
] as const;

export function resolveRate(
  entries: readonly RateCardEntry[],
  input: { market: string; category: WaMessageCategory; onDate: string },
): RateCardEntry | null {
  const eligible = entries
    .filter(
      (e) =>
        e.market === input.market &&
        e.category === input.category &&
        e.effectiveFrom <= input.onDate,
    )
    .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? 1 : -1));
  return eligible[0] ?? null;
}

export function estimateMessageCostUsd(
  category: WaMessageCategory,
  opts?: {
    market?: string;
    onDate?: string;
    entries?: readonly RateCardEntry[];
  },
): { estimated: true; usd: number; source: string } | { estimated: false; errorCode: string } {
  const market = opts?.market ?? "IN";
  const onDate = opts?.onDate ?? new Date().toISOString().slice(0, 10);
  const entries = opts?.entries ?? DEFAULT_IN_RATES;
  const rate = resolveRate(entries, { market, category, onDate });
  if (!rate) return { estimated: false, errorCode: "rate_missing" };
  return { estimated: true, usd: rate.usdPerMessage, source: rate.source };
}
