import { randomBytes } from "node:crypto";
import { sha256Hex } from "./crypto";
import { evaluateWhatsAppGates, graphApiVersion, type MetaEnv } from "./gates";
import { APPROVED_WA_SCOPES, scopesQueryParam } from "./scopes";
import { encryptAccessToken, type WaAccountTokenState } from "./tokens";

const ALLOWED_REDIRECT_PREFIXES = [
  "/app/settings/connected-accounts",
  "/app/automation",
] as const;

export type OAuthStateRecord = {
  state: string;
  organizationId: string;
  actorUserId: string | null;
  redirectTo: string;
  expiresAt: number;
  consumedAt: number | null;
};

export function createOAuthState(): string {
  return randomBytes(24).toString("hex");
}

export function sanitizeOAuthRedirect(redirectTo: string | null | undefined): string {
  const fallback = "/app/settings/connected-accounts";
  if (!redirectTo) return fallback;
  if (!redirectTo.startsWith("/") || redirectTo.startsWith("//")) return fallback;
  if (!ALLOWED_REDIRECT_PREFIXES.some((p) => redirectTo === p || redirectTo.startsWith(`${p}?`))) {
    return fallback;
  }
  return redirectTo.slice(0, 240);
}

/** Embedded Signup / Facebook Login dialog for WhatsApp — gated until review. */
export function buildWhatsAppAuthorizeUrl(input: {
  appId: string;
  redirectUri: string;
  state: string;
  scopes?: readonly string[];
  apiVersion?: string;
}): string {
  const version = input.apiVersion || "v21.0";
  const params = new URLSearchParams({
    client_id: input.appId,
    redirect_uri: input.redirectUri,
    scope: scopesQueryParam(input.scopes ?? APPROVED_WA_SCOPES),
    response_type: "code",
    state: input.state,
  });
  return `https://www.facebook.com/${version}/dialog/oauth?${params.toString()}`;
}

export type StartOAuthResult =
  | { ok: true; authorizeUrl: string; state: string; record: OAuthStateRecord }
  | { ok: false; errorCode: string; error: string };

export function startWhatsAppOAuth(
  input: {
    organizationId: string;
    actorUserId: string | null;
    appOrigin: string;
    redirectTo?: string | null;
  },
  env: MetaEnv = process.env,
  now = Date.now(),
): StartOAuthResult {
  const gates = evaluateWhatsAppGates(env);
  if (!gates.appConfigured) {
    return { ok: false, errorCode: "meta_unconfigured", error: "Meta app credentials missing" };
  }
  if (!gates.encryptionConfigured) {
    return { ok: false, errorCode: "encryption_unconfigured", error: "Token encryption key missing" };
  }
  if (!gates.reviewApproved) {
    return {
      ok: false,
      errorCode: "app_review_pending",
      error: "WhatsApp OAuth gated — Meta App Review / WABA pending",
    };
  }

  const state = createOAuthState();
  const redirectTo = sanitizeOAuthRedirect(input.redirectTo);
  const redirectUri = `${input.appOrigin.replace(/\/$/, "")}/api/whatsapp/oauth/callback`;
  const authorizeUrl = buildWhatsAppAuthorizeUrl({
    appId: env.META_APP_ID!,
    redirectUri,
    state,
    apiVersion: graphApiVersion(env),
  });

  return {
    ok: true,
    authorizeUrl,
    state,
    record: {
      state,
      organizationId: input.organizationId,
      actorUserId: input.actorUserId,
      redirectTo,
      expiresAt: now + 10 * 60 * 1000,
      consumedAt: null,
    },
  };
}

export type CallbackValidation =
  | {
      ok: true;
      organizationId: string;
      actorUserId: string | null;
      redirectTo: string;
      code: string;
    }
  | { ok: false; errorCode: string; error: string };

export function validateOAuthCallback(
  params: {
    state: string | null;
    code: string | null;
    error: string | null;
    stored: OAuthStateRecord | null;
  },
  now = Date.now(),
): CallbackValidation {
  if (params.error) {
    return { ok: false, errorCode: "provider_denied", error: "Provider denied authorization" };
  }
  if (!params.state || !params.code) {
    return { ok: false, errorCode: "missing_params", error: "state and code required" };
  }
  if (!params.stored) {
    return { ok: false, errorCode: "invalid_state", error: "Unknown OAuth state" };
  }
  if (params.stored.consumedAt) {
    return { ok: false, errorCode: "state_replay", error: "OAuth state already used" };
  }
  if (params.stored.expiresAt < now) {
    return { ok: false, errorCode: "state_expired", error: "OAuth state expired" };
  }
  if (params.stored.state !== params.state) {
    return { ok: false, errorCode: "invalid_state", error: "State mismatch" };
  }
  return {
    ok: true,
    organizationId: params.stored.organizationId,
    actorUserId: params.stored.actorUserId,
    redirectTo: params.stored.redirectTo,
    code: params.code,
  };
}

/**
 * Sandbox account registration without inventing Meta tokens.
 * Stores opaque sandbox ciphertext only when encryption configured.
 */
export function registerSandboxAccount(
  input: {
    organizationId: string;
    wabaId?: string;
    phoneNumberId?: string;
    displayPhone?: string;
  },
  env: MetaEnv = process.env,
  now = Date.now(),
):
  | { ok: true; account: WaAccountTokenState }
  | { ok: false; errorCode: string; error: string } {
  const gates = evaluateWhatsAppGates(env);
  if (!gates.encryptionConfigured) {
    return { ok: false, errorCode: "encryption_unconfigured", error: "Encryption key missing" };
  }

  const phoneNumberId = (input.phoneNumberId ?? `sandbox_phone_${now}`).slice(0, 64);
  const wabaId = (input.wabaId ?? `sandbox_waba_${now}`).slice(0, 64);
  const opaque = `sandbox_${sha256Hex(`${input.organizationId}:${phoneNumberId}`).slice(0, 24)}`;

  return {
    ok: true,
    account: {
      organizationId: input.organizationId,
      wabaId,
      phoneNumberId,
      status: "connected",
      scopes: [...APPROVED_WA_SCOPES],
      encrypted: encryptAccessToken(opaque, env),
      expiresAt: now + 3600_000,
    },
  };
}

export function verifyAccountOwnership(input: {
  claimedOrgId: string;
  accountOrgId: string;
  phoneNumberId: string;
  expectedPhoneNumberId: string;
}): { ok: true } | { ok: false; errorCode: string } {
  if (input.claimedOrgId !== input.accountOrgId) {
    return { ok: false, errorCode: "tenant_mismatch" };
  }
  if (input.phoneNumberId !== input.expectedPhoneNumberId) {
    return { ok: false, errorCode: "ownership_mismatch" };
  }
  return { ok: true };
}
