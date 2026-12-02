/**
 * Admin provider-approval checklist (fail-closed).
 * Uses billing package + admin feature flags. Never invents approvals or secrets.
 */
import { evaluateBillingGates, type BillingEnv } from "@growexa/billing/gates";
import { ADMIN_FEATURE_FLAGS } from "./feature-flags";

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

export type ProviderApprovalsEnv = BillingEnv & {
  META_APP_ID?: string;
  META_APP_SECRET?: string;
  META_APP_REVIEW_STATUS?: string;
  META_WEBHOOK_VERIFY_TOKEN?: string;
  IG_TOKEN_ENCRYPTION_KEY?: string;
  WA_PHONE_NUMBER_ID?: string;
  WA_BUSINESS_ACCOUNT_ID?: string;
  WA_ACCESS_TOKEN?: string;
  WA_TOKEN_ENCRYPTION_KEY?: string;
};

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

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

function stateFromChecklist(items: ProviderChecklistItem[], live: boolean): ProviderApprovalState {
  if (live) return "live";
  if (items.some((i) => i.done)) return "pending_approval";
  return "not_live";
}

function metaConfigured(env: ProviderApprovalsEnv): boolean {
  return Boolean(env.META_APP_ID?.trim() && env.META_APP_SECRET?.trim());
}

function metaReviewApproved(env: ProviderApprovalsEnv): boolean {
  return env.META_APP_REVIEW_STATUS === "approved";
}

function igEncryptionOk(env: ProviderApprovalsEnv): boolean {
  const key = env.IG_TOKEN_ENCRYPTION_KEY?.trim() ?? "";
  return /^[0-9a-fA-F]{64}$/.test(key);
}

function waEncryptionOk(env: ProviderApprovalsEnv): boolean {
  const key = (env.WA_TOKEN_ENCRYPTION_KEY ?? env.IG_TOKEN_ENCRYPTION_KEY)?.trim() ?? "";
  return /^[0-9a-fA-F]{64}$/.test(key);
}

function wabaConfigured(env: ProviderApprovalsEnv): boolean {
  return Boolean(
    env.WA_PHONE_NUMBER_ID?.trim() &&
      env.WA_BUSINESS_ACCOUNT_ID?.trim() &&
      (env.WA_ACCESS_TOKEN?.trim() || metaConfigured(env)),
  );
}

export function listAdminProviderApprovals(
  env: ProviderApprovalsEnv = process.env,
): ProviderApprovalRow[] {
  const billing = evaluateBillingGates(env);
  const metaApp = metaConfigured(env);
  const review = metaReviewApproved(env);
  const webhook = Boolean(env.META_WEBHOOK_VERIFY_TOKEN?.trim());
  const igEnc = igEncryptionOk(env);
  const igLive = metaApp && igEnc && review;
  const waLive = metaApp && waEncryptionOk(env) && wabaConfigured(env) && review;

  const metaChecklist: ProviderChecklistItem[] = [
    { label: "App credentials configured", done: metaApp },
    { label: "Token encryption configured", done: igEnc },
    { label: "Webhook verify token configured", done: webhook },
    { label: "App Review approved", done: review },
  ];

  const waChecklist: ProviderChecklistItem[] = [
    { label: "Meta app credentials configured", done: metaApp },
    { label: "WABA / phone number configured", done: wabaConfigured(env) },
    { label: "Token encryption configured", done: waEncryptionOk(env) },
    { label: "App Review approved", done: review },
  ];

  const razorpayChecklist: ProviderChecklistItem[] = [
    { label: "Razorpay keys configured", done: billing.razorpayConfigured },
    { label: "Webhook secret configured", done: billing.webhookSecretConfigured },
    { label: "Prices approved", done: billing.pricesApproved },
    { label: "Payments live flag on", done: billing.paymentsLive },
    { label: "Razorpay mode = live", done: billing.mode === "live" },
  ];

  return [
    {
      id: "meta-instagram",
      label: "Meta · Instagram messaging",
      state: stateFromChecklist(metaChecklist, igLive),
      summary: igLive
        ? "Outbound Instagram messaging gates are clear."
        : "Live Instagram sends stay unavailable until credentials and App Review clear.",
      checklist: metaChecklist,
    },
    {
      id: "meta-whatsapp",
      label: "Meta · WhatsApp Cloud API",
      state: stateFromChecklist(waChecklist, waLive),
      summary: waLive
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
      id: "billing",
      label: "Billing module (admin)",
      state:
        ADMIN_FEATURE_FLAGS.billingLive && billing.liveChargesAllowed
          ? "live"
          : ADMIN_FEATURE_FLAGS.billingLive || billing.billingLiveFlag
            ? "pending_approval"
            : "not_live",
      summary:
        ADMIN_FEATURE_FLAGS.billingLive && billing.liveChargesAllowed
          ? "Admin billing surfaces and live charges are enabled."
          : "Admin billing stays gated until the live flag and Razorpay gates clear.",
      checklist: [
        { label: "billingLive flag", done: ADMIN_FEATURE_FLAGS.billingLive },
        { label: "paymentsProvider flag", done: ADMIN_FEATURE_FLAGS.paymentsProvider },
        { label: "Live charges allowed", done: billing.liveChargesAllowed },
      ],
    },
    {
      id: "marketplace",
      label: "Creator marketplace",
      state: ADMIN_FEATURE_FLAGS.marketplaceLive ? "pending_approval" : "not_live",
      summary: ADMIN_FEATURE_FLAGS.marketplaceLive
        ? "Marketplace flag on — confirm settlements before claiming live GMV."
        : "Marketplace moderation and settlements stay unavailable until founder activation.",
      checklist: [
        { label: "marketplaceLive flag", done: ADMIN_FEATURE_FLAGS.marketplaceLive },
        {
          label: "Settlement env ready",
          done: truthy(env.GROWEXA_MARKETPLACE_SETTLEMENT_LIVE) && billing.razorpayConfigured,
        },
      ],
    },
    {
      id: "campaigns",
      label: "Campaign moderation",
      state: ADMIN_FEATURE_FLAGS.campaignModerationLive ? "pending_approval" : "not_live",
      summary: ADMIN_FEATURE_FLAGS.campaignModerationLive
        ? "Campaign moderation flag on — settlements still need provider gates."
        : "Campaign moderation stays unavailable until activation.",
      checklist: [
        {
          label: "campaignModerationLive flag",
          done: ADMIN_FEATURE_FLAGS.campaignModerationLive,
        },
      ],
    },
    {
      id: "regional-media",
      label: "Regional media",
      state: ADMIN_FEATURE_FLAGS.regionalMediaLive ? "pending_approval" : "not_live",
      summary: ADMIN_FEATURE_FLAGS.regionalMediaLive
        ? "Regional media flag on — bookings and payments still need sub-gates."
        : "Regional media stays unavailable until activation.",
      checklist: [
        { label: "regionalMediaLive flag", done: ADMIN_FEATURE_FLAGS.regionalMediaLive },
        {
          label: "Bookings env ready",
          done: truthy(env.GROWEXA_REGIONAL_MEDIA_BOOKINGS_LIVE),
        },
      ],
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
