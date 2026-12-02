import type { EarningsSnapshot, MarketplaceEarningsStatus } from "./types";

export type LedgerRow = {
  id: string;
  amountMinor: number;
  feeMinor: number;
  status: MarketplaceEarningsStatus;
  settledAt: string | null;
};

/**
 * Build earnings snapshot from approved ledger rows only.
 * Empty ledger → honest zeros + ledgerEmpty; never invent balances/escrow.
 */
export function buildEarningsSnapshot(input: {
  rows: LedgerRow[];
  gated: boolean;
}): EarningsSnapshot {
  if (input.gated) {
    return {
      pendingMinor: 0,
      settledMinor: 0,
      currency: "INR",
      rows: [],
      ledgerEmpty: true,
      gated: true,
    };
  }

  let pendingMinor = 0;
  let settledMinor = 0;
  for (const row of input.rows) {
    if (row.amountMinor < 0 || row.feeMinor < 0) continue;
    if (row.status === "pending") pendingMinor += row.amountMinor;
    if (row.status === "settled") settledMinor += row.amountMinor;
  }

  return {
    pendingMinor,
    settledMinor,
    currency: "INR",
    rows: input.rows,
    ledgerEmpty: input.rows.length === 0,
    gated: false,
  };
}
