import type { SelfServeRole } from "@growexa/auth";

/**
 * Explicit feature gates for dashboard chrome.
 * Live integrations stay off until their epics + approvals land.
 */
export const FEATURE_FLAGS = {
  /**
   * Creator workspace chrome (nav + automation entry).
   * Batch L — unlocks UI; Meta live send and marketplaceLive stay separate.
   */
  creatorLive: true,
  /** AI Studio tools — founder-confirmed for commercial product */
  aiStudioLive: true,
  /**
   * Brand workspace chrome (nav + discovery entry).
   * Batch L — unlocks UI; marketplaceLive / campaignsLive stay separate.
   */
  brandLive: true,
  /**
   * Agency multi-client workspaces.
   * Schema + UI scaffolding on; data fail-closed without Supabase keys.
   */
  agencyClientsLive: true,
  /** Lead CRM list/detail/pipeline/follow-ups */
  leadCrmLive: true,
  /** In-app notifications persistence (app_notifications + RLS) */
  notificationsBackend: true,
  /** Billing / entitlements service */
  billingLive: false,
  /** OAuth connected accounts (Meta, etc.) */
  oauthConnectionsLive: false,
  /**
   * Instagram automation scaffolding.
   * UI + fail-closed gates on; live Meta sends still require credentials + App Review flag.
   */
  instagramAutomationLive: true,
  /**
   * WhatsApp automation scaffolding.
   * UI + fail-closed gates on; live Cloud API sends require WABA + Meta App Review flag.
   */
  whatsappAutomationLive: true,
  /**
   * Analytics & reporting scaffolding.
   * Dashboards + event schema on; GA4/Meta insights/email stay fail-closed without credentials.
   */
  analyticsLive: true,
  /**
   * Creator marketplace live actions.
   * Schema + gated UI scaffolding ship; create/apply/pay stay fail-closed until live.
   */
  marketplaceLive: false,
  /**
   * Batch I — marketplace directory / profile / earnings **reads** (honest empties).
   * Create / apply / settle stay on marketplaceLive.
   */
  marketplaceReadsLive: true,
  /**
   * Regional media marketplace.
   * Schema + gated UI scaffolding ship; bookings/import stay fail-closed until live.
   */
  regionalMediaLive: false,
  /**
   * Batch I — regional media directory / pages **reads** (honest empties).
   * Register / book / import stay on regionalMediaLive.
   */
  regionalMediaReadsLive: true,
  /**
   * Campaign management.
   * Schema + gated UI scaffolding ship; wizard/applications/settlements stay fail-closed until live.
   */
  campaignsLive: false,
  /**
   * Batch I — campaign list / timeline **reads** (honest empties).
   * Create / invite / settle stay on campaignsLive.
   */
  campaignsReadsLive: true,
  /**
   * Batch K — local schema writes for catalog modules (profiles, campaign drafts,
   * regional registration, shortlist). Not a commercial live claim:
   * settlements / Meta send / Razorpay stay on their separate gates.
   */
  localCatalogWrites: true,
  /**
   * Batch K — native Growexa workflow canvas + simulation runs (not n8n OEM).
   * Live Meta send stays fail-closed.
   */
  nativeWorkflowBuilderLive: true,
  /**
   * Batch K — simulated unified inbox (sim_* tables only; never claims Meta live).
   */
  simulatedUnifiedInboxLive: true,
  /**
   * Batch L — local creator tools (rate calculator, invoice, media kit preview,
   * contracts drafts). No commercial marketplace claim; no fake GMV.
   */
  creatorToolsLive: true,
  /**
   * Batch L — local shortlist / services / draft applications under localCatalogWrites.
   * Settlement and commercial apply stay on marketplaceLive + provider gates.
   */
  localMarketplaceMutations: true,
  /**
   * Batch L1 — AI workforce agents (Sales/Support/Onboarding).
   * Execution still requires OPENAI_API_KEY; never invent completions.
   */
  aiAgentsLive: true,
  /**
   * Batch L2 — local in-process workflow execution (mode=local).
   * Live Meta send stays fail-closed; n8n remains B-N8N-1.
   */
  localWorkflowExecutionLive: true,
} as const;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return FEATURE_FLAGS[flag];
}

/** Org types deferred from primary chrome unless explicitly enabled. */
export function isDeferredOrgType(orgType: SelfServeRole): boolean {
  // Batch L — creator/brand chrome unlocked; commercial live flags stay separate.
  void orgType;
  return false;
}

export function defaultHomePath(orgType: SelfServeRole): string {
  if (orgType === "creator") return "/app/creator";
  if (orgType === "brand") return "/app/brand";
  return "/app";
}
