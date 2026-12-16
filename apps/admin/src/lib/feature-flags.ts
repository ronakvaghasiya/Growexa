/**
 * Admin surface gates. Live marketplace/finance/provider actions stay off
 * until schema + approvals exist — never invent metrics or charges.
 */
export const ADMIN_FEATURE_FLAGS = {
  marketplaceLive: false,
  /**
   * Batch I — creators table reads (directory list).
   * Moderation writes / marketplace live stay on marketplaceLive.
   */
  creatorsReadLive: true,
  /**
   * Batch I — campaigns table reads (listing + filters).
   * Status transitions stay on campaignModerationLive.
   */
  campaignsReadLive: true,
  /**
   * Batch I — regional_media_pages reads.
   * Import / ownership mutations stay on regionalMediaLive.
   */
  regionalMediaReadLive: true,
  billingLive: false,
  /**
   * Batch G — plans/pricing/subscription table reads (draft vs prices_approved).
   * Live charges + checkout stay on billingLive / paymentsProvider.
   */
  billingCatalogLive: true,
  /** Batch G — billing_payment_events reads; Razorpay execution stays off. */
  transactionsReadLive: true,
  /** CA-approved formal finance close — stays off until B-GST-1 / CA. */
  financeLive: false,
  /** Batch E — schema-derived P&L from invoices + expenses (not financeLive). */
  pnlLive: true,
  /** Batch E — tax planning summaries + CSV; filings stay Unavailable. */
  taxPlanningLive: true,
  paymentsProvider: false,
  /**
   * Batch H — campaign_commission_rules + snapshots reads.
   * Rule writes / marketplace live stay on marketplaceLive.
   */
  commissionsReadLive: true,
  /**
   * Batch H — earnings ledger + campaign settlements reads + estimated notes.
   * Razorpay payout execution stays on paymentsProvider.
   */
  payoutsReadLive: true,
  /** Batch D — admin draft/publish + public published-only reads */
  cmsLive: true,
  /** Batch A shipped — keep honest with live Help/admin queue */
  supportTicketsLive: true,
  /** Licensed n8n / workflow ops — stays off (B-N8N-1). */
  automationWorkflowsLive: false,
  /** Batch F — schema dispatch log reads (not workflow builder). */
  automationLogsLive: true,
  regionalMediaLive: false,
  /** Batch C — admin review queue against existing verification tables (not marketplaceLive) */
  verificationQueueLive: true,
  campaignModerationLive: false,
  /** Batch F — ai_usage_events reads + filters (provider metering still off). */
  apiUsageLive: true,
  /** Batch F — credit accounts/ledger + manual grant RPC (not Razorpay top-up). */
  aiCreditsLive: true,
  /** Batch F — billing_refunds reads; provider execution stays on paymentsProvider. */
  refundsReadLive: true,
  /** Batch D — coupon catalog CRUD (checkout still billingLive-gated) */
  couponsLive: true,
  /** Batch D — platform expense ledger */
  expensesLive: true,
  /** Batch L1 — Super Admin AI Agent Control Centre */
  aiAgentsControlLive: true,
} as const;

export type AdminFeatureFlag = keyof typeof ADMIN_FEATURE_FLAGS;

export function isAdminFeatureEnabled(flag: AdminFeatureFlag): boolean {
  return ADMIN_FEATURE_FLAGS[flag];
}
