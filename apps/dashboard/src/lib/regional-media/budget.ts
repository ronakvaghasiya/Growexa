import type { BudgetQuote } from "./types";

const DEFAULT_QUOTE_TTL_MS = 48 * 60 * 60 * 1000;
const GST_NOTE = "GST not calculated — pending CA review (B-GST-2)";

export type BudgetLineInput = {
  pageId: string;
  unitPriceMinor: number;
  unavailable?: boolean;
};

/**
 * Server recomputes minor units — never trust client totals.
 * GST gate stays honest (not applied until CA review).
 */
export function computeBudgetQuote(input: {
  lines: BudgetLineInput[];
  platformFeeBps?: number;
  now?: Date;
  quoteTtlMs?: number;
}): { ok: true; quote: BudgetQuote } | { ok: false; error: string } {
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    return { ok: false, error: "empty_quote" };
  }

  const lineItems: BudgetQuote["lineItems"] = [];
  let subtotalMinor = 0;

  for (const line of input.lines) {
    if (!Number.isInteger(line.unitPriceMinor) || line.unitPriceMinor <= 0) {
      return { ok: false, error: "invalid_unit_price" };
    }
    const unavailable = Boolean(line.unavailable);
    lineItems.push({
      pageId: line.pageId,
      unitPriceMinor: line.unitPriceMinor,
      unavailable,
    });
    if (!unavailable) {
      subtotalMinor += line.unitPriceMinor;
    }
  }

  if (subtotalMinor <= 0) return { ok: false, error: "no_available_lines" };

  const bps = input.platformFeeBps ?? 0;
  if (!Number.isInteger(bps) || bps < 0 || bps > 5000) {
    return { ok: false, error: "invalid_fee_bps" };
  }
  const platformFeeMinor = Math.floor((subtotalMinor * bps) / 10_000);

  // GST not applied until B-GST-2 — honest zero + note
  const gstApplicable = false;
  const gstMinor = 0;
  const totalMinor = subtotalMinor + platformFeeMinor + gstMinor;

  const now = input.now ?? new Date();
  const ttl = input.quoteTtlMs ?? DEFAULT_QUOTE_TTL_MS;
  const expiresAt = new Date(now.getTime() + ttl).toISOString();

  return {
    ok: true,
    quote: {
      subtotalMinor,
      platformFeeMinor,
      gstMinor,
      gstApplicable,
      gstNote: GST_NOTE,
      totalMinor,
      currency: "INR",
      expiresAt,
      lineItems,
    },
  };
}

export function isQuoteExpired(expiresAt: string, now = new Date()): boolean {
  const t = Date.parse(expiresAt);
  if (!Number.isFinite(t)) return true;
  return t <= now.getTime();
}
