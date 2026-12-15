import type { MetricProvenance, MetricValue } from "./types";

export type CommercialMetricLine = MetricValue & {
  label: string;
  note?: string;
};

export type CommercialReadinessInput = {
  /** Profiles / accounts (acquisition) — real table count */
  profilesCount: number;
  /** Profiles with onboarding_completed_at set */
  onboardedCount: number;
  /** Organizations (activated workspaces) */
  organizationsCount: number;
  /** Rows in billing_subscriptions */
  subscriptionsCount: number;
  /** Sum of paid invoice totals in minor units when invoice ledger exists */
  subscriptionRevenueMinor: number;
  /** Agency fee ledger present? null = missing ledger */
  agencyRevenueMinor: number | null;
  /** Sum of marketplace fee_minor when earnings ledger exists */
  marketplaceFeesMinor: number;
  /** API/provider cost ledger in INR minor — null when only token meters exist */
  apiCostMinor: number | null;
  /** Gross / net require finance P&L ledger — null until available */
  grossMinor: number | null;
  netMinor: number | null;
  asOf?: string | null;
};

function line(
  key: string,
  label: string,
  value: number | null,
  unit: MetricValue["unit"],
  provenance: MetricProvenance,
  source: string,
  asOf: string | null,
  note?: string,
): CommercialMetricLine {
  return { key, label, value, unit, provenance, source, asOf, note };
}

/**
 * Platform commercial readiness metrics — zeros from real empty tables,
 * Unavailable (null + provenance) when no ledger exists. Never invent GMV.
 */
export function buildCommercialReadinessMetrics(
  input: CommercialReadinessInput,
): CommercialMetricLine[] {
  const asOf = input.asOf ?? null;
  const acquisition = Math.max(0, input.profilesCount);
  const onboarded = Math.max(0, input.onboardedCount);
  const conversion =
    acquisition === 0 ? null : Math.min(1, onboarded / acquisition);

  return [
    line(
      "acquisition_profiles",
      "Acquisition (profiles)",
      acquisition,
      "count",
      "verified",
      "profiles",
      asOf,
      "Account rows — not fabricated traffic.",
    ),
    line(
      "activation_onboarded",
      "Activation (onboarded)",
      onboarded,
      "count",
      "verified",
      "profiles",
      asOf,
      "Profiles with onboarding_completed_at.",
    ),
    line(
      "activation_organizations",
      "Workspaces",
      Math.max(0, input.organizationsCount),
      "count",
      "verified",
      "organizations",
      asOf,
    ),
    line(
      "conversion_onboard_rate",
      "Conversion (onboard / signup)",
      conversion,
      "ratio",
      conversion == null ? "unavailable" : "verified",
      "profiles",
      asOf,
      conversion == null ? "Undefined until at least one profile exists." : undefined,
    ),
    line(
      "subscriptions_count",
      "Subscriptions",
      Math.max(0, input.subscriptionsCount),
      "count",
      "verified",
      "billing_subscriptions",
      asOf,
    ),
    line(
      "subscription_revenue_minor",
      "Subscription revenue",
      Math.max(0, input.subscriptionRevenueMinor),
      "minor_units",
      "verified",
      "billing_invoices",
      asOf,
      "Sum of paid invoice totals (₹ minor). Empty ledger → ₹0.",
    ),
    line(
      "agency_revenue_minor",
      "Agency revenue",
      input.agencyRevenueMinor,
      "minor_units",
      input.agencyRevenueMinor == null ? "unavailable" : "verified",
      "agency_fee_ledger",
      asOf,
      input.agencyRevenueMinor == null
        ? "No agency fee ledger — Unavailable (align Batch 4 P&L honesty)."
        : undefined,
    ),
    line(
      "marketplace_fees_minor",
      "Marketplace fees",
      Math.max(0, input.marketplaceFeesMinor),
      "minor_units",
      "verified",
      "marketplace_earnings_ledger",
      asOf,
      "fee_minor sum — ₹0 when ledger empty; discovery still gated.",
    ),
    line(
      "api_cost_minor",
      "API costs",
      input.apiCostMinor,
      "minor_units",
      input.apiCostMinor == null ? "unavailable" : "verified",
      "provider_cost_ledger",
      asOf,
      input.apiCostMinor == null
        ? "Token usage meters ≠ INR cost ledger — Unavailable."
        : undefined,
    ),
    line(
      "gross_minor",
      "Gross",
      input.grossMinor,
      "minor_units",
      input.grossMinor == null ? "unavailable" : "verified",
      "finance_ledger",
      asOf,
      input.grossMinor == null
        ? "P&L ledger missing — Unavailable."
        : "Ex-GST recognized revenue from paid invoices (schema-derived).",
    ),
    line(
      "net_minor",
      "Net",
      input.netMinor,
      "minor_units",
      input.netMinor == null ? "unavailable" : "verified",
      "finance_ledger",
      asOf,
      input.netMinor == null
        ? "P&L ledger missing — Unavailable."
        : "Estimated net from invoice + expense rollup — not CA-approved.",
    ),
  ];
}
