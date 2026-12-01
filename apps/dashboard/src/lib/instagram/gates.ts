export type MetaEnv = Record<string, string | undefined>;

export type MetaGateStatus = {
  appConfigured: boolean;
  encryptionConfigured: boolean;
  webhookVerifyConfigured: boolean;
  reviewApproved: boolean;
  liveSendAllowed: boolean;
  reasons: string[];
};

export function getMetaAppReviewStatus(env: MetaEnv = process.env): "pending" | "approved" {
  return env.META_APP_REVIEW_STATUS === "approved" ? "approved" : "pending";
}

export function isMetaAppConfigured(env: MetaEnv = process.env): boolean {
  return Boolean(env.META_APP_ID?.trim() && env.META_APP_SECRET?.trim());
}

export function isIgTokenEncryptionConfigured(env: MetaEnv = process.env): boolean {
  const key = env.IG_TOKEN_ENCRYPTION_KEY?.trim() ?? "";
  // 32-byte hex = 64 chars
  return /^[0-9a-fA-F]{64}$/.test(key);
}

export function isMetaWebhookVerifyConfigured(env: MetaEnv = process.env): boolean {
  return Boolean(env.META_WEBHOOK_VERIFY_TOKEN?.trim());
}

/** Live outbound IG messaging — fail closed without credentials + human review flag. */
export function isInstagramLiveSendAllowed(env: MetaEnv = process.env): boolean {
  return (
    isMetaAppConfigured(env) &&
    isIgTokenEncryptionConfigured(env) &&
    getMetaAppReviewStatus(env) === "approved"
  );
}

export function evaluateMetaGates(env: MetaEnv = process.env): MetaGateStatus {
  const reasons: string[] = [];
  const appConfigured = isMetaAppConfigured(env);
  const encryptionConfigured = isIgTokenEncryptionConfigured(env);
  const webhookVerifyConfigured = isMetaWebhookVerifyConfigured(env);
  const reviewApproved = getMetaAppReviewStatus(env) === "approved";

  if (!appConfigured) reasons.push("META_APP_ID/SECRET missing");
  if (!encryptionConfigured) reasons.push("IG_TOKEN_ENCRYPTION_KEY missing or invalid");
  if (!webhookVerifyConfigured) reasons.push("META_WEBHOOK_VERIFY_TOKEN missing");
  if (!reviewApproved) reasons.push("META_APP_REVIEW_STATUS pending");

  return {
    appConfigured,
    encryptionConfigured,
    webhookVerifyConfigured,
    reviewApproved,
    liveSendAllowed: isInstagramLiveSendAllowed(env),
    reasons,
  };
}

export function graphApiVersion(env: MetaEnv = process.env): string {
  return env.META_GRAPH_API_VERSION?.trim() || "v21.0";
}
