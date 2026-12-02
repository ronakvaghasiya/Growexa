import type { BudgetQuote } from "./types";

const GST_NOTE = "GST not calculated — pending CA review (B-GST-2)";

export type AllocationInput = {
  label: string;
  amountMinor: number;
};

/**
 * Server recomputes minor units — never trust client totals.
 * Allocations must not exceed campaign budget; no retroactive fee rewrite.
 */
export function reconcileBudget(input: {
  budgetTotalMinor: number;
  allocations: AllocationInput[];
  platformFeeBps?: number;
}): { ok: true; quote: BudgetQuote; allocatedMinor: number } | { ok: false; error: string } {
  if (!Number.isInteger(input.budgetTotalMinor) || input.budgetTotalMinor < 0) {
    return { ok: false, error: "invalid_budget_total" };
  }
  if (!Array.isArray(input.allocations)) return { ok: false, error: "invalid_allocations" };

  let allocatedMinor = 0;
  for (const row of input.allocations) {
    if (typeof row.label !== "string" || !row.label.trim() || row.label.trim().length > 160) {
      return { ok: false, error: "invalid_allocation_label" };
    }
    if (!Number.isInteger(row.amountMinor) || row.amountMinor < 0) {
      return { ok: false, error: "invalid_allocation_amount" };
    }
    allocatedMinor += row.amountMinor;
  }

  if (allocatedMinor > input.budgetTotalMinor) {
    return { ok: false, error: "over_budget" };
  }

  const bps = input.platformFeeBps ?? 0;
  if (!Number.isInteger(bps) || bps < 0 || bps > 5000) {
    return { ok: false, error: "invalid_fee_bps" };
  }

  const subtotalMinor = allocatedMinor;
  const platformFeeMinor = Math.floor((subtotalMinor * bps) / 10_000);
  const gstApplicable = false;
  const gstMinor = 0;
  const totalMinor = subtotalMinor + platformFeeMinor + gstMinor;

  return {
    ok: true,
    allocatedMinor,
    quote: {
      subtotalMinor,
      platformFeeMinor,
      gstMinor,
      gstApplicable,
      gstNote: GST_NOTE,
      totalMinor,
      currency: "INR",
      feeBps: bps,
    },
  };
}

export function canApproveQuoteSnapshot(input: {
  quoteApproved: boolean;
  orgRole: "owner" | "admin" | "member";
}): boolean {
  if (input.quoteApproved) return false;
  return input.orgRole === "owner" || input.orgRole === "admin";
}
