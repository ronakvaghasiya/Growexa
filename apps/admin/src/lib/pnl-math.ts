/** Pure P&L rollup — no invented GMV; GST excluded from recognized revenue. */

export type PnlLedgerInputs = {
  /** Paid invoice subtotals (ex-GST). */
  recognizedRevenueMinor: number;
  /** Paid invoice tax_minor — collected GST reserve, not filed. */
  collectedTaxReserveMinor: number;
  /** Paid invoice totals (cash in). */
  cashInMinor: number;
  /** Non-voided platform_expenses kind=actual. */
  opexActualMinor: number;
  /** Non-voided platform_expenses kind=estimated. */
  opexEstimatedMinor: number;
  /**
   * Marketplace / pass-through GMV fee slice when a ledger exists.
   * null = Unavailable (do not invent).
   */
  directCostsMinor: number | null;
  /** Invoice count contributing to revenue (paid). */
  paidInvoiceCount: number;
  /** Active expense row count (non-voided). */
  expenseCount: number;
};

export type PnlLine = {
  key: string;
  label: string;
  valueMinor: number | null;
  provenance: "verified" | "derived" | "unavailable";
  note: string;
};

export type PnlSnapshot = {
  lines: PnlLine[];
  /** recognizedRevenue − opexActual − (directCosts ?? 0); labeled estimated. */
  estimatedNetMinor: number;
  assumptions: string[];
};

export function buildPnlSnapshot(input: PnlLedgerInputs): PnlSnapshot {
  const direct = input.directCostsMinor;
  const directForNet = direct ?? 0;
  const estimatedNet =
    input.recognizedRevenueMinor - input.opexActualMinor - directForNet;

  const lines: PnlLine[] = [
    {
      key: "recognized_revenue",
      label: "Recognized revenue (ex-GST)",
      valueMinor: input.recognizedRevenueMinor,
      provenance: "verified",
      note: `Sum of paid billing_invoices.subtotal_minor (${input.paidInvoiceCount} invoices). Excludes tax_minor and pass-through GMV.`,
    },
    {
      key: "collected_tax_reserve",
      label: "Collected tax reserve (GST on invoices)",
      valueMinor: input.collectedTaxReserveMinor,
      provenance: "verified",
      note: "Sum of paid billing_invoices.tax_minor — reserve only; not a filing.",
    },
    {
      key: "cash_in",
      label: "Cash in (invoice totals)",
      valueMinor: input.cashInMinor,
      provenance: "verified",
      note: "Sum of paid billing_invoices.total_minor (subtotal + tax).",
    },
    {
      key: "direct_costs",
      label: "Direct costs",
      valueMinor: direct,
      provenance: direct == null ? "unavailable" : "verified",
      note:
        direct == null
          ? "No dedicated COGS ledger beyond marketplace fees — shown Unavailable when fee ledger absent."
          : "Marketplace platform fees from earnings ledger (not creator GMV).",
    },
    {
      key: "opex_actual",
      label: "Operating expenses (actual)",
      valueMinor: input.opexActualMinor,
      provenance: "verified",
      note: `Non-voided platform_expenses kind=actual (${input.expenseCount} active rows counted across kinds).`,
    },
    {
      key: "opex_estimated",
      label: "Operating expenses (estimated)",
      valueMinor: input.opexEstimatedMinor,
      provenance: "verified",
      note: "Non-voided platform_expenses kind=estimated — excluded from estimated net.",
    },
    {
      key: "estimated_net",
      label: "Estimated net (ex-GST revenue − actual opex − direct)",
      valueMinor: estimatedNet,
      provenance: "derived",
      note:
        direct == null
          ? "Derived locally; direct costs treated as ₹0 because ledger is Unavailable. Not CA-approved."
          : "Derived locally from ledgers. Not CA-approved P&L.",
    },
  ];

  return {
    lines,
    estimatedNetMinor: estimatedNet,
    assumptions: [
      "Recognized revenue excludes GST (tax_minor) and creator/marketplace pass-through GMV.",
      "Estimated expenses are shown separately and do not reduce estimated net.",
      "Tax reserve is invoice-collected GST only — not filed and not income.",
      "financeLive stays false until CA-approved formal close; this surface is schema-derived honesty.",
    ],
  };
}

export function formatInrMinor(minor: number | null): string {
  if (minor == null) return "Unavailable";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minor / 100);
}
