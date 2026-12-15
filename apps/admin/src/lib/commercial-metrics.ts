import { buildCommercialReadinessMetrics, type CommercialMetricLine } from "@growexa/analytics";
import {
  countBillingSubscriptions,
  countOnboardedProfiles,
  countOrganizations,
  countProfiles,
  sumMarketplaceFeesMinor,
  sumPaidInvoiceTotalMinor,
} from "./admin-data";
import { loadPnlSnapshot } from "./pnl-data";
import { adminSupabaseReady } from "./supabase";

export type CommercialMetricsSnapshot = {
  ready: boolean;
  lines: CommercialMetricLine[];
  generatedAt: string;
};

/**
 * ₹0-honest commercial metrics from real tables.
 * Agency revenue / API INR cost / gross / net stay Unavailable without ledgers.
 */
export async function loadCommercialMetricsSnapshot(): Promise<CommercialMetricsSnapshot> {
  const generatedAt = new Date().toISOString();
  if (!adminSupabaseReady()) {
    return {
      ready: false,
      generatedAt,
      lines: buildCommercialReadinessMetrics({
        profilesCount: 0,
        onboardedCount: 0,
        organizationsCount: 0,
        subscriptionsCount: 0,
        subscriptionRevenueMinor: 0,
        agencyRevenueMinor: null,
        marketplaceFeesMinor: 0,
        apiCostMinor: null,
        grossMinor: null,
        netMinor: null,
        asOf: null,
      }),
    };
  }

  const [profiles, onboarded, orgs, subs, invoiceMinor, marketplaceFees, pnl] =
    await Promise.all([
      countProfiles(),
      countOnboardedProfiles(),
      countOrganizations(),
      countBillingSubscriptions(),
      sumPaidInvoiceTotalMinor(),
      sumMarketplaceFeesMinor(),
      loadPnlSnapshot({ from: null, to: null }),
    ]);

  const recognized =
    pnl.snapshot.lines.find((l) => l.key === "recognized_revenue")?.valueMinor ?? 0;

  return {
    ready: true,
    generatedAt,
    lines: buildCommercialReadinessMetrics({
      profilesCount: profiles,
      onboardedCount: onboarded,
      organizationsCount: orgs,
      subscriptionsCount: subs,
      subscriptionRevenueMinor: invoiceMinor,
      agencyRevenueMinor: null,
      marketplaceFeesMinor: marketplaceFees,
      apiCostMinor: null,
      grossMinor: recognized,
      netMinor: pnl.snapshot.estimatedNetMinor,
      asOf: generatedAt,
    }),
  };
}

export function formatCommercialValue(line: CommercialMetricLine): string {
  if (line.provenance === "unavailable" || line.value == null) return "Unavailable";
  if (line.unit === "ratio") return `${(line.value * 100).toFixed(1)}%`;
  if (line.unit === "minor_units") {
    const rupees = line.value / 100;
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(rupees);
  }
  return String(line.value);
}
