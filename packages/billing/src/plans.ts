import type { BillingInterval, PlanVersion } from "./types";

/**
 * Draft SaaS plan catalog for schema/tests only.
 * BUSINESS_RULES.md figures are UNVALIDATED — pricesApproved is always false here.
 * Live checkout must refuse until founder+CA lock prices AND env gate flips.
 */
const DRAFT_ENTITLEMENTS = {
  starter: {
    seats: 3,
    leadsPerMonth: 500,
    aiCreditsPerMonth: 100,
    features: ["crm", "pipeline", "follow_ups"] as const,
  },
  growth: {
    seats: 10,
    leadsPerMonth: 5_000,
    aiCreditsPerMonth: 1_000,
    features: ["crm", "pipeline", "follow_ups", "instagram", "whatsapp", "studio"] as const,
  },
} as const;

/** Draft minor-unit amounts — not approved list prices. Sandbox/tests only. */
const DRAFT_AMOUNTS = {
  starter_month: 99_900, // ₹999.00 draft
  starter_year: 999_900, // ₹9,999.00 draft
  growth_month: 499_900, // ₹4,999.00 draft
  growth_year: 4_999_900, // ₹49,999.00 draft
} as const;

function plan(
  partial: Omit<PlanVersion, "currency" | "pricesApproved" | "active"> & {
    pricesApproved?: boolean;
    active?: boolean;
  },
): PlanVersion {
  return {
    ...partial,
    currency: "INR",
    pricesApproved: partial.pricesApproved ?? false,
    active: partial.active ?? true,
  };
}

export const PLAN_CATALOG: readonly PlanVersion[] = [
  plan({
    id: "plan_starter_month_v1",
    code: "starter",
    name: "Starter",
    version: 1,
    interval: "month",
    amountMinor: DRAFT_AMOUNTS.starter_month,
    entitlements: { ...DRAFT_ENTITLEMENTS.starter, features: [...DRAFT_ENTITLEMENTS.starter.features] },
  }),
  plan({
    id: "plan_starter_year_v1",
    code: "starter",
    name: "Starter",
    version: 1,
    interval: "year",
    amountMinor: DRAFT_AMOUNTS.starter_year,
    entitlements: { ...DRAFT_ENTITLEMENTS.starter, features: [...DRAFT_ENTITLEMENTS.starter.features] },
  }),
  plan({
    id: "plan_growth_month_v1",
    code: "growth",
    name: "Growth",
    version: 1,
    interval: "month",
    amountMinor: DRAFT_AMOUNTS.growth_month,
    entitlements: { ...DRAFT_ENTITLEMENTS.growth, features: [...DRAFT_ENTITLEMENTS.growth.features] },
  }),
  plan({
    id: "plan_growth_year_v1",
    code: "growth",
    name: "Growth",
    version: 1,
    interval: "year",
    amountMinor: DRAFT_AMOUNTS.growth_year,
    entitlements: { ...DRAFT_ENTITLEMENTS.growth, features: [...DRAFT_ENTITLEMENTS.growth.features] },
  }),
];

export function getPlanById(planVersionId: string): PlanVersion | null {
  return PLAN_CATALOG.find((p) => p.id === planVersionId) ?? null;
}

export function getPlanByCodeInterval(
  code: string,
  interval: BillingInterval,
): PlanVersion | null {
  return PLAN_CATALOG.find((p) => p.code === code && p.interval === interval && p.active) ?? null;
}

export function listActivePlans(): PlanVersion[] {
  return PLAN_CATALOG.filter((p) => p.active);
}

/** Server-side price validation — rejects unapproved prices for live charges. */
export function assertPlanPriceForCheckout(plan: PlanVersion, requireApproved: boolean): void {
  if (!plan.active) throw new Error("plan_inactive");
  if (!Number.isInteger(plan.amountMinor) || plan.amountMinor <= 0) {
    throw new Error("invalid_plan_amount");
  }
  if (requireApproved && !plan.pricesApproved) {
    throw new Error("prices_unapproved");
  }
}

export function isUpgrade(from: PlanVersion, to: PlanVersion): boolean {
  if (from.currency !== to.currency) return false;
  return to.amountMinor > from.amountMinor;
}

export function isDowngrade(from: PlanVersion, to: PlanVersion): boolean {
  if (from.currency !== to.currency) return false;
  return to.amountMinor < from.amountMinor;
}
