/**
 * Admin surface gates. Live marketplace/finance/provider actions stay off
 * until schema + approvals exist — never invent metrics or charges.
 */
export const ADMIN_FEATURE_FLAGS = {
  marketplaceLive: false,
  billingLive: false,
  /** CA-approved formal finance close — stays off until B-GST-1 / CA. */
  financeLive: false,
  /** Batch E — schema-derived P&L from invoices + expenses (not financeLive). */
  pnlLive: true,
  /** Batch E — tax planning summaries + CSV; filings stay Unavailable. */
  taxPlanningLive: true,
  paymentsProvider: false,
  /** Batch D — admin draft/publish + public published-only reads */
  cmsLive: true,
  /** Batch A shipped — keep honest with live Help/admin queue */
  supportTicketsLive: true,
  automationWorkflowsLive: false,
  regionalMediaLive: false,
  /** Batch C — admin review queue against existing verification tables (not marketplaceLive) */
  verificationQueueLive: true,
  campaignModerationLive: false,
  apiUsageLive: false,
  aiCreditsLive: false,
  /** Batch D — coupon catalog CRUD (checkout still billingLive-gated) */
  couponsLive: true,
  /** Batch D — platform expense ledger */
  expensesLive: true,
} as const;

export type AdminFeatureFlag = keyof typeof ADMIN_FEATURE_FLAGS;

export function isAdminFeatureEnabled(flag: AdminFeatureFlag): boolean {
  return ADMIN_FEATURE_FLAGS[flag];
}
