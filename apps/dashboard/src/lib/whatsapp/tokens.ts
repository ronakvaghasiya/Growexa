import { decryptToken, encryptToken, type EncryptedToken } from "./crypto";
import {
  evaluateWhatsAppGates,
  isWhatsAppLiveSendAllowed,
  waEncryptionKey,
  type MetaEnv,
} from "./gates";
import { hasRequiredMessagingScopes } from "./scopes";

export type WaAccountTokenState = {
  organizationId: string;
  wabaId: string;
  phoneNumberId: string;
  status: "connected" | "expired" | "revoked" | "denied" | "disconnected" | "pending";
  scopes: string[];
  encrypted: EncryptedToken | null;
  expiresAt: number | null;
};

export type TokenUsability =
  | { ok: true; accessToken: string }
  | { ok: false; errorCode: string; error: string };

export function encryptAccessToken(accessToken: string, env: MetaEnv = process.env): EncryptedToken {
  const key = waEncryptionKey(env);
  if (!key) throw new Error("encryption_unconfigured");
  return encryptToken(accessToken, key);
}

export function decryptAccessToken(encrypted: EncryptedToken, env: MetaEnv = process.env): string {
  const key = waEncryptionKey(env);
  if (!key) throw new Error("encryption_unconfigured");
  return decryptToken(encrypted, key);
}

export function isTokenExpired(expiresAt: number | null, now = Date.now(), skewMs = 60_000): boolean {
  if (expiresAt == null) return true;
  return expiresAt <= now + skewMs;
}

export function assertTokenUsable(
  account: WaAccountTokenState,
  env: MetaEnv = process.env,
  now = Date.now(),
): TokenUsability {
  if (!evaluateWhatsAppGates(env).encryptionConfigured) {
    return { ok: false, errorCode: "encryption_unconfigured", error: "Encryption key missing" };
  }
  if (account.status === "revoked" || account.status === "denied" || account.status === "disconnected") {
    return { ok: false, errorCode: "account_inactive", error: `Account status ${account.status}` };
  }
  if (!account.encrypted) {
    return { ok: false, errorCode: "token_missing", error: "No stored token" };
  }
  if (isTokenExpired(account.expiresAt, now)) {
    return { ok: false, errorCode: "token_expired", error: "Token expired — sends disabled" };
  }
  if (!hasRequiredMessagingScopes(account.scopes)) {
    return { ok: false, errorCode: "scopes_insufficient", error: "Missing messaging scopes" };
  }
  try {
    const accessToken = decryptAccessToken(account.encrypted, env);
    return { ok: true, accessToken };
  } catch {
    return { ok: false, errorCode: "decrypt_failed", error: "Token decrypt failed" };
  }
}

export function accountPublicView(account: {
  phoneNumberId: string;
  wabaId: string;
  displayPhone?: string | null;
  displayName?: string | null;
  status: string;
  scopes: string[];
  expiresAt: number | null;
}): {
  phoneNumberId: string;
  wabaId: string;
  displayPhone: string | null;
  displayName: string | null;
  status: string;
  scopes: string[];
  expiresAt: number | null;
} {
  return {
    phoneNumberId: account.phoneNumberId,
    wabaId: account.wabaId,
    displayPhone: account.displayPhone ?? null,
    displayName: account.displayName ?? null,
    status: account.status,
    scopes: account.scopes,
    expiresAt: account.expiresAt,
  };
}

/** Never return ciphertext; live path still gated. */
export function assertLiveTokenForSend(
  account: WaAccountTokenState,
  env: MetaEnv = process.env,
  now = Date.now(),
): TokenUsability {
  if (!isWhatsAppLiveSendAllowed(env)) {
    return { ok: false, errorCode: "live_send_gated", error: "Live WhatsApp sends gated" };
  }
  return assertTokenUsable(account, env, now);
}
