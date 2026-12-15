import { sumMarketplaceFeesMinor } from "./admin-data";
import { buildPnlSnapshot, type PnlSnapshot } from "./pnl-math";
import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type PnlPeriod = {
  from: string | null;
  to: string | null;
};

export type PnlLoadResult = {
  ready: boolean;
  generatedAt: string;
  period: PnlPeriod;
  snapshot: PnlSnapshot;
};

function parseDateBound(raw: string | undefined, fallback: string | null): string | null {
  if (!raw?.trim()) return fallback;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) return fallback;
  return raw.trim();
}

export function resolvePnlPeriod(params: {
  from?: string;
  to?: string;
}): PnlPeriod {
  return {
    from: parseDateBound(params.from, null),
    to: parseDateBound(params.to, null),
  };
}

export async function loadPnlSnapshot(period: PnlPeriod): Promise<PnlLoadResult> {
  const generatedAt = new Date().toISOString();
  if (!adminSupabaseReady()) {
    return {
      ready: false,
      generatedAt,
      period,
      snapshot: buildPnlSnapshot({
        recognizedRevenueMinor: 0,
        collectedTaxReserveMinor: 0,
        cashInMinor: 0,
        opexActualMinor: 0,
        opexEstimatedMinor: 0,
        directCostsMinor: null,
        paidInvoiceCount: 0,
        expenseCount: 0,
      }),
    };
  }

  const supabase = await createAdminSupabase();

  let invoiceQuery = supabase
    .from("billing_invoices")
    .select("subtotal_minor, tax_minor, total_minor, paid_at, issued_at")
    .eq("status", "paid");

  if (period.from) {
    invoiceQuery = invoiceQuery.gte("paid_at", `${period.from}T00:00:00.000Z`);
  }
  if (period.to) {
    invoiceQuery = invoiceQuery.lte("paid_at", `${period.to}T23:59:59.999Z`);
  }

  let expenseQuery = supabase
    .from("platform_expenses")
    .select("amount_paise, kind")
    .is("voided_at", null);

  if (period.from) expenseQuery = expenseQuery.gte("incurred_on", period.from);
  if (period.to) expenseQuery = expenseQuery.lte("incurred_on", period.to);

  const [invoicesRes, expensesRes, marketplaceFees] = await Promise.all([
    invoiceQuery,
    expenseQuery,
    sumMarketplaceFeesMinor(),
  ]);

  let recognized = 0;
  let taxReserve = 0;
  let cashIn = 0;
  for (const row of invoicesRes.data ?? []) {
    recognized += Number((row as { subtotal_minor: number }).subtotal_minor) || 0;
    taxReserve += Number((row as { tax_minor: number }).tax_minor) || 0;
    cashIn += Number((row as { total_minor: number }).total_minor) || 0;
  }

  let opexActual = 0;
  let opexEstimated = 0;
  for (const row of expensesRes.data ?? []) {
    const amount = Number((row as { amount_paise: number }).amount_paise) || 0;
    const kind = (row as { kind: string }).kind;
    if (kind === "estimated") opexEstimated += amount;
    else opexActual += amount;
  }

  // Marketplace fee ledger exists in schema — empty → verified ₹0 (not Unavailable).
  const directCosts = marketplaceFees;

  return {
    ready: true,
    generatedAt,
    period,
    snapshot: buildPnlSnapshot({
      recognizedRevenueMinor: recognized,
      collectedTaxReserveMinor: taxReserve,
      cashInMinor: cashIn,
      opexActualMinor: opexActual,
      opexEstimatedMinor: opexEstimated,
      directCostsMinor: directCosts,
      paidInvoiceCount: (invoicesRes.data ?? []).length,
      expenseCount: (expensesRes.data ?? []).length,
    }),
  };
}
