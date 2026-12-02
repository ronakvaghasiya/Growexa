/**
 * Operator-facing provider approval checklist (fail-closed).
 * Never invent approvals; never surface secrets or ticket IDs.
 */
import { evaluateBillingGates, type BillingEnv } from "@growexa/billing/gates";
import { FEATURE_FLAGS } from "./feature-flags";
import { evaluateMetaGates, type MetaEnv } from "./instagram/gates";
import { evaluateWhatsAppGates } from "./whatsapp/gates";
import { evaluateMarketplaceGates } from "./marketplace/gates";
import { evaluateCampaignGates } from "./campaigns/gates";
import { evaluateRegionalMediaGates } from "./regional-media/gates";

export type ProviderApprovalState = "live" | "pending_approval" | "not_live";

export type ProviderChecklistItem = {
  label: string;
  done: boolean;
};

export type ProviderApprovalRow = {
  id: string;
  label: string;
  state: ProviderApprovalState;
  summary: string;
  checklist: ProviderChecklistItem[];
};

export type ProviderApprovalsEnv = MetaEnv & BillingEnv;

export function providerStateLabel(state: ProviderApprovalState): string {
  if (state === "live") return "Live";
  if (state === "pending_approval") return "Pending approval";
  return "Not live";
}

export function providerStateBadgeVariant(
  state: ProviderApprovalState,
): "success" | "warning" | "muted" {
  if (state === "live") return "success";
  if (state === "pending_approval") return "warning";
  return "muted";
}

function stateFromChecklist(items: ProviderChecklistItem[], live: boolean): ProviderApprovalState {
  if (live) return "live";
  if (items.some((i) => i.done)) return "pending_approval";
  return "not_live";
}

/** Aggregate Meta / Razorpay / marketplace-class gates for settings UI. */
export function listProviderApprovals(
  env: ProviderApprovalsEnv = process.env,
): ProviderApprovalRow[] {
  const meta = evaluateMetaGates(env);
  const wa = evaluateWhatsAppGates(env);
  const billing = evaluateBillingGates(env);
  const marketplace = evaluateMarketplaceGates({
    marketplaceLive: FEATURE_FLAGS.marketplaceLive,
    env,
  });
  const campaigns = evaluateCampaignGates({
    campaignsLive: FEATURE_FLAGS.campaignsLive,
    env,
  });
  const regional = evaluateRegionalMediaGates({
    regionalMediaLive: FEATURE_FLAGS.regionalMediaLive,
    env,
  });

  const metaChecklist: ProviderChecklistItem[] = [
    { label: "App credentials configured", done: meta.appConfigured },
    { label: "Token encryption configured", done: meta.encryptionConfigured },
    { label: "Webhook verify token configured", done: meta.webhookVerifyConfigured },
    { label: "App Review approved", done: meta.reviewApproved },
  ];

  const waChecklist: ProviderChecklistItem[] = [
    { label: "Meta app credentials configured", done: wa.appConfigured },
    { label: "WABA / phone number configured", done: wa.wabaConfigured },
    { label: "Token encryption configured", done: wa.encryptionConfigured },
    { label: "App Review approved", done: wa.reviewApproved },
  ];

  const razorpayChecklist: ProviderChecklistItem[] = [
    { label: "Razorpay keys configured", done: billing.razorpayConfigured },
    { label: "Webhook secret configured", done: billing.webhookSecretConfigured },
    { label: "Prices approved", done: billing.pricesApproved },
    { label: "Payments live flag on", done: billing.paymentsLive },
    { label: "Razorpay mode = live", done: billing.mode === "live" },
  ];

  const marketplaceChecklist: ProviderChecklistItem[] = [
    { label: "Marketplace live flag", done: marketplace.marketplaceLiveFlag },
    { label: "Applications live", done: marketplace.applicationsAllowed },
    { label: "Settlements live", done: marketplace.settlementLiveAllowed },
  ];

  const campaignsChecklist: ProviderChecklistItem[] = [
    { label: "Campaigns live flag", done: campaigns.campaignsLiveFlag },
    { label: "Management allowed", done: campaigns.managementAllowed },
    { label: "Settlements allowed", done: campaigns.settlementsAllowed },
  ];

  const regionalChecklist: ProviderChecklistItem[] = [
    { label: "Regional media live flag", done: regional.regionalMediaLiveFlag },
    { label: "Directory allowed", done: regional.directoryLiveAllowed },
    { label: "Bookings allowed", done: regional.bookingsAllowed },
    { label: "Payments allowed", done: regional.paymentsAllowed },
  ];

  const billingChromeLive =
    FEATURE_FLAGS.billingLive && billing.liveChargesAllowed;

  return [
    {
      id: "meta-instagram",
      label: "Meta · Instagram messaging",
      state: stateFromChecklist(metaChecklist, meta.liveSendAllowed),
      summary: meta.liveSendAllowed
        ? "Outbound Instagram messaging gates are clear."
        : "Live Instagram sends stay unavailable until credentials and App Review clear.",
      checklist: metaChecklist,
    },
    {
      id: "meta-whatsapp",
      label: "Meta · WhatsApp Cloud API",
      state: stateFromChecklist(waChecklist, wa.liveSendAllowed),
      summary: wa.liveSendAllowed
        ? "Outbound WhatsApp messaging gates are clear."
        : "Live WhatsApp sends stay unavailable until WABA, credentials, and App Review clear.",
      checklist: waChecklist,
    },
    {
      id: "razorpay",
      label: "Razorpay · live charges",
      state: stateFromChecklist(razorpayChecklist, billing.liveChargesAllowed),
      summary: billing.liveChargesAllowed
        ? "Live Razorpay charges are allowed."
        : "Live charges stay unavailable until keys, price approval, and live mode clear.",
      checklist: razorpayChecklist,
    },
    {
      id: "billing-chrome",
      label: "Billing module",
      state: billingChromeLive
        ? "live"
        : FEATURE_FLAGS.billingLive || billing.billingLiveFlag
          ? "pending_approval"
          : "not_live",
      summary: billingChromeLive
        ? "Billing chrome and live charges are enabled."
        : "Billing chrome stays gated until the live flag and Razorpay gates clear.",
      checklist: [
        { label: "billingLive flag", done: FEATURE_FLAGS.billingLive },
        { label: "Live charges allowed", done: billing.liveChargesAllowed },
      ],
    },
    {
      id: "marketplace",
      label: "Creator marketplace",
      state: stateFromChecklist(
        marketplaceChecklist,
        marketplace.marketplaceLiveFlag && marketplace.discoveryLiveAllowed,
      ),
      summary: marketplace.marketplaceLiveFlag
        ? "Marketplace flag on — confirm settlements and applications before claiming live GMV."
        : "Marketplace discovery and settlements stay unavailable until founder activation.",
      checklist: marketplaceChecklist,
    },
    {
      id: "campaigns",
      label: "Campaigns",
      state: stateFromChecklist(campaignsChecklist, campaigns.campaignsLiveFlag),
      summary: campaigns.campaignsLiveFlag
        ? "Campaigns flag on — settlements still need provider gates."
        : "Campaign wizard and settlements stay unavailable until activation.",
      checklist: campaignsChecklist,
    },
    {
      id: "regional-media",
      label: "Regional media",
      state: stateFromChecklist(regionalChecklist, regional.regionalMediaLiveFlag),
      summary: regional.regionalMediaLiveFlag
        ? "Regional media flag on — bookings and payments still need sub-gates."
        : "Regional media directory and bookings stay unavailable until activation.",
      checklist: regionalChecklist,
    },
  ];
}

export function countProviderStates(rows: ProviderApprovalRow[]): {
  live: number;
  pending: number;
  notLive: number;
} {
  return {
    live: rows.filter((r) => r.state === "live").length,
    pending: rows.filter((r) => r.state === "pending_approval").length,
    notLive: rows.filter((r) => r.state === "not_live").length,
  };
}
