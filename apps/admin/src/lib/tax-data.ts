import {
  buildTaxPlanningSnapshot,
  type TaxPlanningSnapshot,
} from "./tax-planning";
import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type TaxPeriod = {
  from: string;
  to: string;
  label: string;
};

export type TaxLoadResult = {
  ready: boolean;
  generatedAt: string;
  period: TaxPeriod;
  snapshot: TaxPlanningSnapshot;
};

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Default: calendar YTD through today (UTC). */
export function resolveTaxPeriod(params: {
  from?: string;
  to?: string;
}): TaxPeriod {
  const today = isoDate(new Date());
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const from =
    params.from && /^\d{4}-\d{2}-\d{2}$/.test(params.from) ? params.from : yearStart;
  const to = params.to && /^\d{4}-\d{2}-\d{2}$/.test(params.to) ? params.to : today;
  const label =
    from === yearStart && to === today ? `YTD ${today.slice(0, 4)}` : `${from} → ${to}`;
  return { from, to, label };
}

export async function loadTaxPlanningSnapshot(period: TaxPeriod): Promise<TaxLoadResult> {
  const generatedAt = new Date().toISOString();
  if (!adminSupabaseReady()) {
    return {
      ready: false,
      generatedAt,
      period,
      snapshot: buildTaxPlanningSnapshot({
        periodLabel: period.label,
        from: period.from,
        to: period.to,
        collectedGstMinor: 0,
        taxableBaseMinor: 0,
        paidInvoiceCount: 0,
        billingProfilesWithGstin: 0,
        caApprovedProfiles: 0,
        eligibleInputCreditsMinor: null,
      }),
    };
  }

  const supabase = await createAdminSupabase();

  const [invoicesRes, gstinRes, caRes] = await Promise.all([
    supabase
      .from("billing_invoices")
      .select("subtotal_minor, tax_minor, paid_at")
      .eq("status", "paid")
      .gte("paid_at", `${period.from}T00:00:00.000Z`)
      .lte("paid_at", `${period.to}T23:59:59.999Z`),
    supabase
      .from("billing_profiles")
      .select("organization_id", { count: "exact", head: true })
      .not("gstin", "is", null),
    supabase
      .from("billing_profiles")
      .select("organization_id", { count: "exact", head: true })
      .eq("ca_approved", true),
  ]);

  let collected = 0;
  let base = 0;
  for (const row of invoicesRes.data ?? []) {
    collected += Number((row as { tax_minor: number }).tax_minor) || 0;
    base += Number((row as { subtotal_minor: number }).subtotal_minor) || 0;
  }

  return {
    ready: true,
    generatedAt,
    period,
    snapshot: buildTaxPlanningSnapshot({
      periodLabel: period.label,
      from: period.from,
      to: period.to,
      collectedGstMinor: collected,
      taxableBaseMinor: base,
      paidInvoiceCount: (invoicesRes.data ?? []).length,
      billingProfilesWithGstin: gstinRes.count ?? 0,
      caApprovedProfiles: caRes.count ?? 0,
      eligibleInputCreditsMinor: null,
    }),
  };
}
