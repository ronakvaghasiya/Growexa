/**
 * Public pricing catalog — merge static shapes with DB drafts when Supabase anon is set.
 * Never invent list prices: amount_minor only when prices_approved=true from RPC.
 */

import {
  pricingPlans as staticPlans,
  publicPricesApproved as staticApproved,
  type PricingPlan,
} from "../content/pricing";

export type DbPlanRow = {
  id: string;
  code: string;
  name: string;
  version: number;
  interval: "month" | "year"; // maps from RPC billing_interval
  amount_minor: number | null;
  currency: string;
  prices_approved: boolean;
};

export type PricingCatalogSnapshot = {
  source: "static" | "static+db" | "db";
  anyPricesApproved: boolean;
  plans: PricingPlan[];
  dbRows: DbPlanRow[];
  disclaimer: string;
};

function formatInrMinor(minor: number): string {
  const rupees = minor / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

async function fetchDbPlans(): Promise<DbPlanRow[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anon) return [];

  try {
    const endpoint = `${url}/rest/v1/rpc/list_public_billing_plans`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: anon,
        Authorization: `Bearer ${anon}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: "{}",
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as unknown;
    if (!Array.isArray(json)) return [];
    return json
      .map((row) => {
        const r = row as Record<string, unknown>;
        if (typeof r.id !== "string" || typeof r.code !== "string") return null;
        return {
          id: r.id,
          code: r.code,
          name: typeof r.name === "string" ? r.name : r.code,
          version: typeof r.version === "number" ? r.version : 1,
          interval:
            r.billing_interval === "year" || r.interval === "year" ? "year" : "month",
          amount_minor: typeof r.amount_minor === "number" ? r.amount_minor : null,
          currency: typeof r.currency === "string" ? r.currency : "INR",
          prices_approved: r.prices_approved === true,
        } satisfies DbPlanRow;
      })
      .filter((r): r is DbPlanRow => r != null);
  } catch {
    return [];
  }
}

function dbRowToPlan(row: DbPlanRow): PricingPlan {
  const approved = row.prices_approved && row.amount_minor != null;
  const display = approved ? formatInrMinor(row.amount_minor!) : "On inquiry";
  const segment =
    row.code.includes("creator")
      ? "creator"
      : row.code.includes("brand")
        ? "brand"
        : row.code.includes("business")
          ? "business"
          : "agency";

  return {
    id: row.id,
    name: row.name,
    segment,
    summary: approved
      ? `Catalog plan ${row.code} (v${row.version}). Checkout stays off until billing is live.`
      : `Draft catalog row ${row.code} — amount hidden until prices_approved.`,
    pricesApproved: false, // UI type locks false; approved amounts surface via monthlyDisplay only
    monthlyDisplay: row.interval === "month" ? display : "On inquiry",
    yearlyDisplay: row.interval === "year" ? display : "On inquiry",
    limits: [
      `Interval: ${row.interval}`,
      approved ? "Founder/CA approved list amount" : "Draft — not a customer list price",
      "No live checkout on this page",
    ],
    notes: [
      approved
        ? "Approved amount shown; payment provider still required for charges."
        : "Unapproved drafts never show invented INR on the public site.",
    ],
    ctaHref: `/contact?intent=pricing&segment=${segment}`,
    ctaLabel: approved ? "Talk to sales" : "Request pricing",
  };
}

/**
 * Prefer static marketing shapes; overlay/append DB drafts for honesty when available.
 * Approved DB amounts may replace matching static "On inquiry" displays for same code prefix.
 */
export async function loadPricingCatalog(): Promise<PricingCatalogSnapshot> {
  const dbRows = await fetchDbPlans();
  const anyApproved = dbRows.some((r) => r.prices_approved && r.amount_minor != null);

  if (dbRows.length === 0) {
    return {
      source: "static",
      anyPricesApproved: staticApproved,
      plans: staticPlans,
      dbRows: [],
      disclaimer:
        "Draft catalog — list prices are not founder/CA approved. Inquiry only; no live checkout or invented INR amounts.",
    };
  }

  // Keep static plans as primary marketing copy; append distinct DB codes not already covered
  const staticCodes = new Set(staticPlans.map((p) => p.id));
  const extras = dbRows
    .filter((r) => !staticCodes.has(r.id) && !staticCodes.has(r.code))
    .map(dbRowToPlan);

  // If any DB row is approved, surface those as additional cards with real amounts
  const approvedCards = dbRows.filter((r) => r.prices_approved && r.amount_minor != null).map(dbRowToPlan);

  const plans = [
    ...staticPlans.map((p) => ({
      ...p,
      notes: [
        ...p.notes,
        dbRows.length
          ? `DB catalog linked (${dbRows.length} active version(s)) — unapproved amounts stay hidden.`
          : "",
      ].filter(Boolean),
    })),
    ...approvedCards,
    ...extras.filter((e) => !approvedCards.some((a) => a.id === e.id)),
  ];

  return {
    source: extras.length || approvedCards.length ? "static+db" : "static+db",
    anyPricesApproved: anyApproved || staticApproved,
    plans,
    dbRows,
    disclaimer: anyApproved
      ? "Some catalog amounts are founder/CA approved. Checkout still requires billingLive + payment provider — this page never charges cards."
      : "DB draft catalog loaded — amounts stay On inquiry until prices_approved. No invented INR.",
  };
}
