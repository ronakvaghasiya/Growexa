import { getPlanById } from "./plans";
import type { PlanEntitlements, SubscriptionRecord, SubscriptionStatus } from "./types";

export type EntitlementDecision =
  | { allowed: true; planVersionId: string; entitlements: PlanEntitlements }
  | { allowed: false; reason: "default_deny" | "expired" | "inactive" | "feature_denied" | "quota_exceeded" | "cross_tenant" | "no_subscription" };

const ACTIVE: ReadonlySet<SubscriptionStatus> = new Set(["active", "trialing", "canceling"]);

export type UsageSnapshot = {
  seatsUsed: number;
  leadsUsed: number;
  aiCreditsUsed: number;
};

/**
 * Default-deny entitlement check. Expired / inactive plans denied.
 * Concurrent usage limits enforced against provided snapshot.
 */
export function checkEntitlement(input: {
  organizationId: string;
  subscription: SubscriptionRecord | null;
  planVersionId: string | null;
  feature?: string;
  usage?: UsageSnapshot;
  nowMs?: number;
}): EntitlementDecision {
  const { organizationId, subscription, planVersionId, feature, usage } = input;
  const nowMs = input.nowMs ?? Date.now();

  if (!subscription || !planVersionId) {
    return { allowed: false, reason: "no_subscription" };
  }
  if (subscription.organizationId !== organizationId) {
    return { allowed: false, reason: "cross_tenant" };
  }
  if (!ACTIVE.has(subscription.status)) {
    return { allowed: false, reason: "inactive" };
  }
  if (Date.parse(subscription.currentPeriodEnd) <= nowMs) {
    return { allowed: false, reason: "expired" };
  }

  const plan = getPlanById(planVersionId);
  if (!plan) return { allowed: false, reason: "default_deny" };

  if (feature && !plan.entitlements.features.includes(feature)) {
    return { allowed: false, reason: "feature_denied" };
  }

  if (usage) {
    if (usage.seatsUsed > plan.entitlements.seats) {
      return { allowed: false, reason: "quota_exceeded" };
    }
    if (usage.leadsUsed > plan.entitlements.leadsPerMonth) {
      return { allowed: false, reason: "quota_exceeded" };
    }
    if (usage.aiCreditsUsed > plan.entitlements.aiCreditsPerMonth) {
      return { allowed: false, reason: "quota_exceeded" };
    }
  }

  return { allowed: true, planVersionId: plan.id, entitlements: plan.entitlements };
}

export type SubscriptionSnapshot = {
  available: boolean;
  planName: string | null;
  status: string | null;
  usageLabel: string | null;
  billingActionsEnabled: boolean;
  pricesApproved: boolean;
};

/** Snapshot for UI — never invents active plan when billing gated. */
export function buildSubscriptionSnapshot(input: {
  billingConfigured: boolean;
  subscription: SubscriptionRecord | null;
  planVersionId: string | null;
  usage?: UsageSnapshot | null;
  pricesApproved: boolean;
  billingActionsEnabled: boolean;
}): SubscriptionSnapshot {
  if (!input.billingConfigured || !input.subscription || !input.planVersionId) {
    return {
      available: false,
      planName: null,
      status: null,
      usageLabel: null,
      billingActionsEnabled: false,
      pricesApproved: input.pricesApproved,
    };
  }
  const plan = getPlanById(input.planVersionId);
  const usageLabel = input.usage
    ? `${input.usage.leadsUsed}/${plan?.entitlements.leadsPerMonth ?? "—"} leads`
    : null;
  return {
    available: true,
    planName: plan?.name ?? null,
    status: input.subscription.status,
    usageLabel,
    billingActionsEnabled: input.billingActionsEnabled,
    pricesApproved: input.pricesApproved && Boolean(plan?.pricesApproved),
  };
}
