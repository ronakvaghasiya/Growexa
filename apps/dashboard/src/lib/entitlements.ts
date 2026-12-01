import { isFeatureEnabled } from "./feature-flags";

export type SubscriptionSnapshot = {
  available: boolean;
  planName: string | null;
  status: string | null;
  usageLabel: string | null;
  billingActionsEnabled: boolean;
};

/** Entitlement service contract — no invented subscription status. */
export async function getSubscriptionSnapshot(organizationId: string): Promise<SubscriptionSnapshot> {
  void organizationId;
  if (!isFeatureEnabled("billingLive")) {
    return {
      available: false,
      planName: null,
      status: null,
      usageLabel: null,
      billingActionsEnabled: false,
    };
  }
  return {
    available: false,
    planName: null,
    status: null,
    usageLabel: null,
    billingActionsEnabled: false,
  };
}
