/**
 * Admin surface gates. Live marketplace/finance/provider actions stay off
 * until schema + approvals exist — never invent metrics or charges.
 */
export const ADMIN_FEATURE_FLAGS = {
  marketplaceLive: false,
  billingLive: false,
  financeLive: false,
  paymentsProvider: false,
  cmsLive: false,
  /** Batch A shipped — keep honest with live Help/admin queue */
  supportTicketsLive: true,
  automationWorkflowsLive: false,
  regionalMediaLive: false,
  /** Batch C — admin review queue against existing verification tables (not marketplaceLive) */
  verificationQueueLive: true,
  campaignModerationLive: false,
  apiUsageLive: false,
  aiCreditsLive: false,
} as const;

export type AdminFeatureFlag = keyof typeof ADMIN_FEATURE_FLAGS;

export function isAdminFeatureEnabled(flag: AdminFeatureFlag): boolean {
  return ADMIN_FEATURE_FLAGS[flag];
}
