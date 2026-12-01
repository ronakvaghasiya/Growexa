import { randomBytes } from "node:crypto";
import { evaluateMetaGates, graphApiVersion, type MetaEnv } from "./gates";
import { APPROVED_IG_SCOPES, scopesQueryParam } from "./scopes";
import { sha256Hex } from "./crypto";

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

export function buildInstagramAuthorizeUrl(input: {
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
    scope: scopesQueryParam(input.scopes ?? APPROVED_IG_SCOPES),
    response_type: "code",
    state: input.state,
  });
  return `https://www.facebook.com/${version}/dialog/oauth?${params.toString()}`;
}

export type StartOAuthResult =
  | { ok: true; authorizeUrl: string; state: string }
  | { ok: false; errorCode: string; error: string };

export function startInstagramOAuth(
  input: {
    organizationId: string;
    actorUserId: string | null;
    appOrigin: string;
    redirectTo?: string | null;
  },
  env: MetaEnv = process.env,
  now = Date.now(),
): StartOAuthResult & { record?: OAuthStateRecord } {
  const gates = evaluateMetaGates(env);
  if (!gates.appConfigured) {
    return { ok: false, errorCode: "meta_unconfigured", error: "Meta app credentials missing" };
  }
  if (!gates.encryptionConfigured) {
    return { ok: false, errorCode: "encryption_unconfigured", error: "Token encryption key missing" };
  }
  // External onboarding gated until review approved
  if (!gates.reviewApproved) {
    return {
      ok: false,
      errorCode: "app_review_pending",
      error: "Instagram OAuth gated — Meta App Review pending",
    };
  }

  const state = createOAuthState();
  const redirectTo = sanitizeOAuthRedirect(input.redirectTo);
  const redirectUri = `${input.appOrigin.replace(/\/$/, "")}/api/instagram/oauth/callback`;
  const authorizeUrl = buildInstagramAuthorizeUrl({
    appId: env.META_APP_ID!,
    redirectUri,
    state,
    apiVersion: graphApiVersion(env),
  });

  const record: OAuthStateRecord = {
    state,
    organizationId: input.organizationId,
    actorUserId: input.actorUserId,
    redirectTo,
    expiresAt: now + 10 * 60 * 1000,
    consumedAt: null,
  };

  return { ok: true, authorizeUrl, state, record };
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

/** Exchange authorization code — network call only when live send allowed; otherwise dry-run mock. */
export async function exchangeOAuthCode(
  input: {
    code: string;
    redirectUri: string;
  },
  opts?: {
    env?: MetaEnv;
    fetchImpl?: typeof fetch;
    dryRun?: boolean;
  },
): Promise<
  | { ok: true; accessToken: string; expiresIn: number; tokenType: string }
  | { ok: false; errorCode: string; error: string }
> {
  const env = opts?.env ?? process.env;
  const gates = evaluateMetaGates(env);
  if (!gates.appConfigured) {
    return { ok: false, errorCode: "meta_unconfigured", error: "Meta app credentials missing" };
  }
  if (!gates.liveSendAllowed || opts?.dryRun) {
    // Sandbox: never invent a real Meta token shape beyond opaque test marker
    return {
      ok: true,
      accessToken: `sandbox_${sha256Hex(input.code).slice(0, 24)}`,
      expiresIn: 3600,
      tokenType: "bearer",
    };
  }

  const version = graphApiVersion(env);
  const url = new URL(`https://graph.facebook.com/${version}/oauth/access_token`);
  url.searchParams.set("client_id", env.META_APP_ID!);
  url.searchParams.set("client_secret", env.META_APP_SECRET!);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("code", input.code);

  try {
    const res = await (opts?.fetchImpl ?? fetch)(url.toString(), { method: "GET" });
    if (!res.ok) {
      return { ok: false, errorCode: "token_exchange_failed", error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
      token_type?: string;
    };
    if (!json.access_token) {
      return { ok: false, errorCode: "token_missing", error: "No access_token in response" };
    }
    return {
      ok: true,
      accessToken: json.access_token,
      expiresIn: json.expires_in ?? 3600,
      tokenType: json.token_type ?? "bearer",
    };
  } catch {
    return { ok: false, errorCode: "token_exchange_error", error: "Network failure" };
  }
}
