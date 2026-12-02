import type { SelfServeRole } from "@growexa/auth";

/**
 * Explicit feature gates for dashboard chrome.
 * Live integrations stay off until their epics + approvals land.
 */
export const FEATURE_FLAGS = {
  /** Creator collabs / automation / earnings chrome — still deferred */
  creatorLive: false,
  /** AI Studio tools — SCRUM-13 (founder-confirmed despite MVP bias) */
  aiStudioLive: true,
  /** Brand campaigns / discovery / media — deferred */
  brandLive: false,
  /**
   * Agency multi-client workspaces (SCRUM-20).
   * Schema + UI scaffolding on; data fail-closed without Supabase keys.
   */
  agencyClientsLive: true,
  /** Lead CRM list/detail/pipeline/follow-ups — SCRUM-12 */
  leadCrmLive: true,
  /** In-app notifications persistence */
  notificationsBackend: false,
  /** Billing / entitlements service */
  billingLive: false,
  /** OAuth connected accounts (Meta, etc.) */
  oauthConnectionsLive: false,
  /**
   * Instagram automation scaffolding (SCRUM-14).
   * UI + fail-closed gates on; live Meta sends still require credentials + App Review flag.
   */
  instagramAutomationLive: true,
  /**
   * WhatsApp automation scaffolding (SCRUM-15).
   * UI + fail-closed gates on; live Cloud API sends require WABA + Meta App Review flag.
   */
  whatsappAutomationLive: true,
  /**
   * Analytics & reporting scaffolding (SCRUM-21).
   * Dashboards + event schema on; GA4/Meta insights/email stay fail-closed without credentials.
   */
  analyticsLive: true,
  /**
   * Creator marketplace live actions (SCRUM-17).
   * Schema + gated UI scaffolding ship; discovery/listings/payouts stay fail-closed (MVP-deferred).
   */
  marketplaceLive: false,
  /**
   * Regional media marketplace (SCRUM-18).
   * Schema + gated UI scaffolding ship; directory/bookings/import stay fail-closed (MVP-deferred).
   */
  regionalMediaLive: false,
  /**
   * Campaign management (SCRUM-19).
   * Schema + gated UI scaffolding ship; wizard/applications/settlements stay fail-closed (MVP-deferred).
   */
  campaignsLive: false,
} as const;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return FEATURE_FLAGS[flag];
}

/** Org types deferred from MVP primary chrome unless explicitly enabled. */
export function isDeferredOrgType(orgType: SelfServeRole): boolean {
  return orgType === "creator" || orgType === "brand";
}

export function defaultHomePath(orgType: SelfServeRole): string {
  if (orgType === "creator") return "/app/creator";
  if (orgType === "brand") return "/app/brand";
  return "/app";
}
