import {
  evaluateMetaGates,
  getMetaAppReviewStatus,
  graphApiVersion,
  isMetaAppConfigured,
  isMetaWebhookVerifyConfigured,
  type MetaEnv,
  type MetaGateStatus,
} from "../instagram/gates";

export type { MetaEnv };
export { graphApiVersion, getMetaAppReviewStatus, isMetaAppConfigured, isMetaWebhookVerifyConfigured };

export type WaGateStatus = MetaGateStatus & {
  wabaConfigured: boolean;
  encryptionConfigured: boolean;
  liveSendAllowed: boolean;
};

/** Reuse IG encryption key or dedicated WA key (same AES-256-GCM hex). */
export function isWaTokenEncryptionConfigured(env: MetaEnv = process.env): boolean {
  const key = (env.WA_TOKEN_ENCRYPTION_KEY ?? env.IG_TOKEN_ENCRYPTION_KEY)?.trim() ?? "";
  return /^[0-9a-fA-F]{64}$/.test(key);
}

export function isWabaConfigured(env: MetaEnv = process.env): boolean {
  return Boolean(
    env.WA_PHONE_NUMBER_ID?.trim() &&
      env.WA_BUSINESS_ACCOUNT_ID?.trim() &&
      (env.WA_ACCESS_TOKEN?.trim() || isMetaAppConfigured(env)),
  );
}

/**
 * Live outbound WhatsApp messaging — fail closed without Meta app + WABA + review flag.
 * Never invent tokens; unset credentials stay gated.
 */
export function isWhatsAppLiveSendAllowed(env: MetaEnv = process.env): boolean {
  return (
    isMetaAppConfigured(env) &&
    isWaTokenEncryptionConfigured(env) &&
    isWabaConfigured(env) &&
    getMetaAppReviewStatus(env) === "approved"
  );
}

export function evaluateWhatsAppGates(env: MetaEnv = process.env): WaGateStatus {
  const meta = evaluateMetaGates(env);
  const encryptionConfigured = isWaTokenEncryptionConfigured(env);
  const wabaConfigured = isWabaConfigured(env);
  const reasons = [...meta.reasons];

  if (!encryptionConfigured) {
    if (!reasons.includes("IG_TOKEN_ENCRYPTION_KEY missing or invalid")) {
      reasons.push("WA_TOKEN_ENCRYPTION_KEY/IG_TOKEN_ENCRYPTION_KEY missing or invalid");
    }
  }
  if (!wabaConfigured) {
    reasons.push("WA_PHONE_NUMBER_ID / WA_BUSINESS_ACCOUNT_ID (and token path) missing");
  }

  return {
    ...meta,
    encryptionConfigured,
    wabaConfigured,
    liveSendAllowed: isWhatsAppLiveSendAllowed(env),
    reasons,
  };
}

export function waEncryptionKey(env: MetaEnv = process.env): string | undefined {
  return env.WA_TOKEN_ENCRYPTION_KEY?.trim() || env.IG_TOKEN_ENCRYPTION_KEY?.trim();
}
