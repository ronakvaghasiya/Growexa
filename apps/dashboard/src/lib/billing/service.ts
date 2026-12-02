import {
  buildSubscriptionSnapshot,
  checkEntitlement,
  type SubscriptionSnapshot,
  type UsageSnapshot,
} from "@growexa/billing/entitlements";
import { evaluateBillingGates } from "@growexa/billing/gates";
import { getPlanById } from "@growexa/billing/plans";
import type { SubscriptionRecord } from "@growexa/billing";
import { isFeatureEnabled } from "../feature-flags";

/**
 * Dashboard entitlement facade — fail-closed without billingLive + provider config.
 * Never invents an active paid plan.
 */
export async function getSubscriptionSnapshot(organizationId: string): Promise<SubscriptionSnapshot> {
  void organizationId;
  const gates = evaluateBillingGates();
  const billingConfigured =
    isFeatureEnabled("billingLive") && (gates.sandboxCheckoutAllowed || gates.liveChargesAllowed);

  return buildSubscriptionSnapshot({
    billingConfigured,
    subscription: null,
    planVersionId: null,
    usage: null,
    pricesApproved: gates.pricesApproved,
    billingActionsEnabled: false,
  });
}

export function enforceFeature(input: {
  organizationId: string;
  subscription: SubscriptionRecord | null;
  planVersionId: string | null;
  feature: string;
  usage?: UsageSnapshot;
}) {
  if (!isFeatureEnabled("billingLive")) {
    return { allowed: false as const, reason: "default_deny" as const };
  }
  return checkEntitlement(input);
}

export function describePlanForUi(planVersionId: string) {
  const plan = getPlanById(planVersionId);
  if (!plan) return null;
  return {
    id: plan.id,
    name: plan.name,
    interval: plan.interval,
    /** Never expose draft amounts as approved list prices */
    priceDisplay: plan.pricesApproved ? undefined : ("On inquiry" as const),
    pricesApproved: plan.pricesApproved,
  };
}
