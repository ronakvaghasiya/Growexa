"use server";

import { recordProductAnalyticsEvent } from "@/lib/analytics/record-event";
import { requireDashboardWorkspace } from "@/lib/workspace";

/**
 * Honest paid-interest signal while Razorpay live checkout stays gated.
 * Does not invent charges or flip billingLive.
 */
export async function recordSubscriptionIntentAction(formData: FormData) {
  const workspace = await requireDashboardWorkspace("/app/settings/subscription");
  const planCode = String(formData.get("plan_code") ?? "inquiry").trim().slice(0, 64) || "inquiry";
  await recordProductAnalyticsEvent({
    organizationId: workspace.active.organizationId,
    name: "billing.subscription_intent",
    actorUserId: workspace.userId,
    properties: {
      plan_code: planCode,
      checkout: "gated",
      prices_approved: false,
    },
  });
}
