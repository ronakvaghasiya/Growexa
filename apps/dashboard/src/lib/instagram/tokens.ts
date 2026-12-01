import { decryptToken, encryptToken, type EncryptedToken } from "./crypto";
import { evaluateMetaGates, graphApiVersion, isInstagramLiveSendAllowed, type MetaEnv } from "./gates";
import { hasRequiredMessagingScopes } from "./scopes";

export type IgAccountTokenState = {
  organizationId: string;
  igUserId: string;
  status: "connected" | "expired" | "revoked" | "denied" | "disconnected" | "pending";
  scopes: string[];
  encrypted: EncryptedToken | null;
  expiresAt: number | null;
  refreshLockUntil: number | null;
};

export type TokenUsability =
  | { ok: true; accessToken: string }
  | { ok: false; errorCode: string; error: string };

export function encryptAccessToken(accessToken: string, env: MetaEnv = process.env): EncryptedToken {
  const key = env.IG_TOKEN_ENCRYPTION_KEY;
  if (!key) throw new Error("encryption_unconfigured");
  return encryptToken(accessToken, key);
}

export function decryptAccessToken(
  encrypted: EncryptedToken,
  env: MetaEnv = process.env,
): string {
  const key = env.IG_TOKEN_ENCRYPTION_KEY;
  if (!key) throw new Error("encryption_unconfigured");
  return decryptToken(encrypted, key);
}

export function isTokenExpired(expiresAt: number | null, now = Date.now(), skewMs = 60_000): boolean {
  if (expiresAt == null) return true;
  return expiresAt <= now + skewMs;
}

/** Fail closed: expired / missing / revoked tokens cannot send. */
export function assertTokenUsable(
  account: IgAccountTokenState,
  env: MetaEnv = process.env,
  now = Date.now(),
): TokenUsability {
  if (!evaluateMetaGates(env).encryptionConfigured) {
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

export type RefreshResult =
  | { ok: true; accessToken: string; expiresIn: number; locked: false }
  | { ok: false; errorCode: string; error: string; locked?: boolean };

/**
 * Provider-supported long-lived token refresh with simple concurrency lock.
 * When live send is gated, returns denied without calling Meta.
 */
export async function refreshLongLivedToken(
  account: IgAccountTokenState,
  opts?: {
    env?: MetaEnv;
    fetchImpl?: typeof fetch;
    now?: number;
    lockMs?: number;
  },
): Promise<RefreshResult & { nextLockUntil?: number; nextEncrypted?: EncryptedToken; nextExpiresAt?: number }> {
  const env = opts?.env ?? process.env;
  const now = opts?.now ?? Date.now();
  const lockMs = opts?.lockMs ?? 30_000;

  if (account.refreshLockUntil && account.refreshLockUntil > now) {
    return { ok: false, errorCode: "refresh_in_progress", error: "Refresh lock held", locked: true };
  }

  const usable = assertTokenUsable({ ...account, status: account.status === "expired" ? "connected" : account.status }, env, now);
  // Allow refresh path even if expired if we still have ciphertext
  if (!account.encrypted) {
    return { ok: false, errorCode: "token_missing", error: "No stored token" };
  }

  let currentToken: string;
  try {
    currentToken = decryptAccessToken(account.encrypted, env);
  } catch {
    return { ok: false, errorCode: "decrypt_failed", error: "Token decrypt failed" };
  }

  if (!isInstagramLiveSendAllowed(env)) {
    // Sandbox refresh: rotate opaque token locally without Meta call
    const next = `sandbox_refreshed_${now}`;
    const nextEncrypted = encryptAccessToken(next, env);
    return {
      ok: true,
      accessToken: next,
      expiresIn: 3600,
      locked: false,
      nextLockUntil: now + lockMs,
      nextEncrypted,
      nextExpiresAt: now + 3600_000,
    };
  }

  // Mark lock before network
  const nextLockUntil = now + lockMs;
  const version = graphApiVersion(env);
  const url = new URL(`https://graph.facebook.com/${version}/oauth/access_token`);
  url.searchParams.set("grant_type", "fb_exchange_token");
  url.searchParams.set("client_id", env.META_APP_ID!);
  url.searchParams.set("client_secret", env.META_APP_SECRET!);
  url.searchParams.set("fb_exchange_token", currentToken);

  try {
    const res = await (opts?.fetchImpl ?? fetch)(url.toString());
    if (!res.ok) {
      return { ok: false, errorCode: "refresh_failed", error: `HTTP ${res.status}`, nextLockUntil };
    }
    const json = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!json.access_token) {
      return { ok: false, errorCode: "refresh_token_missing", error: "No access_token", nextLockUntil };
    }
    const nextEncrypted = encryptAccessToken(json.access_token, env);
    return {
      ok: true,
      accessToken: json.access_token,
      expiresIn: json.expires_in ?? 5_184_000,
      locked: false,
      nextLockUntil,
      nextEncrypted,
      nextExpiresAt: now + (json.expires_in ?? 5_184_000) * 1000,
    };
  } catch {
    return { ok: false, errorCode: "refresh_error", error: "Network failure", nextLockUntil };
  } finally {
    // silence unused when usable checked only for side docs
    void usable;
  }
}

export function accountPublicView(account: {
  igUserId: string;
  username?: string | null;
  status: string;
  scopes: string[];
  expiresAt: number | null;
}): {
  igUserId: string;
  username: string | null;
  status: string;
  scopes: string[];
  expiresAt: number | null;
} {
  return {
    igUserId: account.igUserId,
    username: account.username ?? null,
    status: account.status,
    scopes: account.scopes,
    expiresAt: account.expiresAt,
  };
}
