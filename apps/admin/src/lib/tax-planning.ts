/** Tax planning summaries — ledger-backed; never claim GST filings without B-GST-1. */

export type TaxPeriodInputs = {
  periodLabel: string;
  from: string;
  to: string;
  /** Sum paid invoices.tax_minor in period. */
  collectedGstMinor: number;
  /** Sum paid invoices.subtotal_minor in period. */
  taxableBaseMinor: number;
  paidInvoiceCount: number;
  /** Profiles with gstin set (count only — no invented filings). */
  billingProfilesWithGstin: number;
  /** Profiles with ca_approved=true. */
  caApprovedProfiles: number;
  /**
   * Eligible input tax credits — null until expense GST breakdown exists.
   */
  eligibleInputCreditsMinor: number | null;
};

export type TaxLine = {
  key: string;
  label: string;
  valueMinor: number | null;
  provenance: "verified" | "derived" | "unavailable";
  note: string;
};

export type TaxPlanningSnapshot = {
  periodLabel: string;
  from: string;
  to: string;
  lines: TaxLine[];
  filingStatus: "unavailable";
  assumptions: string[];
};

export function buildTaxPlanningSnapshot(input: TaxPeriodInputs): TaxPlanningSnapshot {
  const estimatedReserve =
    input.eligibleInputCreditsMinor == null
      ? input.collectedGstMinor
      : Math.max(0, input.collectedGstMinor - input.eligibleInputCreditsMinor);

  const lines: TaxLine[] = [
    {
      key: "taxable_base",
      label: "Taxable base (ex-GST invoice subtotals)",
      valueMinor: input.taxableBaseMinor,
      provenance: "verified",
      note: `Paid invoices in period (${input.paidInvoiceCount}).`,
    },
    {
      key: "collected_gst",
      label: "Collected GST (invoice tax_minor)",
      valueMinor: input.collectedGstMinor,
      provenance: "verified",
      note: "Ledger sum only — not remitted or filed.",
    },
    {
      key: "input_credits",
      label: "Eligible input credits",
      valueMinor: input.eligibleInputCreditsMinor,
      provenance: input.eligibleInputCreditsMinor == null ? "unavailable" : "verified",
      note:
        input.eligibleInputCreditsMinor == null
          ? "platform_expenses has no GST breakdown — credits stay Unavailable."
          : "From expense GST fields when present.",
    },
    {
      key: "estimated_reserve",
      label: "Estimated GST reserve (planning)",
      valueMinor: estimatedReserve,
      provenance: "derived",
      note:
        input.eligibleInputCreditsMinor == null
          ? "Equals collected GST until input credits exist. Planning only."
          : "collected − input credits. Planning only.",
    },
    {
      key: "income_tax_estimate",
      label: "Income-tax estimate",
      valueMinor: null,
      provenance: "unavailable",
      note: "Requires CA review / B-GST-1 — Growexa does not invent income-tax.",
    },
  ];

  return {
    periodLabel: input.periodLabel,
    from: input.from,
    to: input.to,
    lines,
    filingStatus: "unavailable",
    assumptions: [
      `Period ${input.from} → ${input.to} (${input.periodLabel}).`,
      `${input.billingProfilesWithGstin} billing profile(s) have GSTIN; ${input.caApprovedProfiles} CA-approved.`,
      "No automatic GST filing. Filings blocked until B-GST-1 CA advice is archived.",
      "Export is a planning CSV of these lines — not a return.",
    ],
  };
}

export function taxPlanningToCsv(snap: TaxPlanningSnapshot): string {
  const header = ["key", "label", "value_minor", "provenance", "note"].join(",");
  const rows = snap.lines.map((line) =>
    [
      csvEscape(line.key),
      csvEscape(line.label),
      line.valueMinor == null ? "" : String(line.valueMinor),
      csvEscape(line.provenance),
      csvEscape(line.note),
    ].join(","),
  );
  const meta = [
    `# period,${csvEscape(snap.periodLabel)}`,
    `# from,${csvEscape(snap.from)}`,
    `# to,${csvEscape(snap.to)}`,
    `# filing_status,${snap.filingStatus}`,
    `# assumption,${csvEscape("Not a GST return — planning export only")}`,
  ];
  return [...meta, header, ...rows].join("\n") + "\n";
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
