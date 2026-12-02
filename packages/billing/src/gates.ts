/**
 * Fail-closed payment / billing gates.
 * Live Razorpay charges require keys + explicit approval flags — never invent secrets.
 */

/** Env bag — use Record so `process.env` assigns cleanly under Next tsconfigs. */
export type BillingEnv = Record<string, string | undefined>;

export type BillingGateStatus = {
  razorpayConfigured: boolean;
  webhookSecretConfigured: boolean;
  pricesApproved: boolean;
  paymentsLive: boolean;
  billingLiveFlag: boolean;
  mode: "sandbox" | "live" | "unconfigured";
  /** True only when live charges against Razorpay are allowed. */
  liveChargesAllowed: boolean;
  /** True when sandbox adapter + draft catalog may run (still no live money). */
  sandboxCheckoutAllowed: boolean;
  reasons: string[];
};

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

export function isRazorpayConfigured(env: BillingEnv = process.env): boolean {
  return Boolean(env.RAZORPAY_KEY_ID?.trim() && env.RAZORPAY_KEY_SECRET?.trim());
}

export function isRazorpayWebhookConfigured(env: BillingEnv = process.env): boolean {
  return Boolean(env.RAZORPAY_WEBHOOK_SECRET?.trim());
}

export function arePricesApproved(env: BillingEnv = process.env): boolean {
  return truthy(env.GROWEXA_PRICES_APPROVED);
}

export function arePaymentsLive(env: BillingEnv = process.env): boolean {
  return truthy(env.GROWEXA_PAYMENTS_LIVE) || truthy(env.BILLING_LIVE);
}

export function razorpayMode(env: BillingEnv = process.env): "sandbox" | "live" | "unconfigured" {
  if (!isRazorpayConfigured(env)) return "unconfigured";
  const m = env.RAZORPAY_MODE?.trim().toLowerCase();
  if (m === "live") return "live";
  return "sandbox";
}

/**
 * Live money movement — fail closed without keys + price approval + live flag + live mode.
 */
export function isLiveChargesAllowed(env: BillingEnv = process.env): boolean {
  return (
    isRazorpayConfigured(env) &&
    arePricesApproved(env) &&
    arePaymentsLive(env) &&
    razorpayMode(env) === "live"
  );
}

/**
 * Sandbox checkout scaffolding — needs keys but never moves live money.
 * Still blocked when prices are claimed live without approval.
 */
export function isSandboxCheckoutAllowed(env: BillingEnv = process.env): boolean {
  return isRazorpayConfigured(env) && razorpayMode(env) === "sandbox";
}

export function evaluateBillingGates(env: BillingEnv = process.env): BillingGateStatus {
  const razorpayConfigured = isRazorpayConfigured(env);
  const webhookSecretConfigured = isRazorpayWebhookConfigured(env);
  const pricesApproved = arePricesApproved(env);
  const paymentsLive = arePaymentsLive(env);
  const billingLiveFlag = truthy(env.BILLING_LIVE);
  const mode = razorpayMode(env);
  const reasons: string[] = [];

  if (!razorpayConfigured) reasons.push("RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing");
  if (!webhookSecretConfigured) reasons.push("RAZORPAY_WEBHOOK_SECRET missing");
  if (!pricesApproved) reasons.push("GROWEXA_PRICES_APPROVED not set (founder+CA pending)");
  if (!paymentsLive) reasons.push("GROWEXA_PAYMENTS_LIVE / BILLING_LIVE not enabled");
  if (mode === "live" && !pricesApproved) {
    reasons.push("live Razorpay mode refused while prices unapproved");
  }

  return {
    razorpayConfigured,
    webhookSecretConfigured,
    pricesApproved,
    paymentsLive,
    billingLiveFlag,
    mode,
    liveChargesAllowed: isLiveChargesAllowed(env),
    sandboxCheckoutAllowed: isSandboxCheckoutAllowed(env),
    reasons,
  };
}

/** Deny any charge path that would hit live provider without full gates. */
export function assertChargeAllowed(env: BillingEnv, intent: "sandbox" | "live"): void {
  const gates = evaluateBillingGates(env);
  if (intent === "live") {
    if (!gates.liveChargesAllowed) throw new Error("live_charges_gated");
    return;
  }
  if (!gates.sandboxCheckoutAllowed) throw new Error("sandbox_checkout_gated");
}
