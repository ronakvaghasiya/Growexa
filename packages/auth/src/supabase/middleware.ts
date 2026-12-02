import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, type SupabasePublicConfig } from "../config";
import { resolveAuthGate } from "../gate";
import { hasAdminMfaAssurance } from "../mfa";
import { safeRedirectPath } from "../redirects";

export type MiddlewareGateOptions = {
  config: Partial<SupabasePublicConfig>;
  loginPath?: string;
  requireEmailVerified?: boolean;
  requireOnboarding?: boolean;
  requirePlatformAdmin?: boolean;
  requireMfaAal2?: boolean;
  mfaPath?: string;
  onboardingPath?: string;
  verifyEmailPath?: string;
  /**
   * Forwarded into every NextResponse.next so RSC can read x-nonce / request CSP
   * (Batch O nonce pipeline). When set, cookie refresh must recreate with these headers.
   */
  requestHeaders?: Headers;
};

async function readOnboardingComplete(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("profiles")
    .select("onboarding_completed_at")
    .eq("id", userId)
    .maybeSingle();
  return Boolean(data?.onboarding_completed_at);
}

async function readPlatformAdmin(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .maybeSingle();
  return Boolean(data?.user_id);
}

function nextPassthrough(request: NextRequest, requestHeaders?: Headers): NextResponse {
  if (requestHeaders) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  return NextResponse.next({ request });
}

export async function updateSessionAndAuthorize(
  request: NextRequest,
  options: MiddlewareGateOptions,
): Promise<NextResponse> {
  const requestHeaders = options.requestHeaders;
  let response = nextPassthrough(request, requestHeaders);

  if (!isSupabaseConfigured(options.config)) {
    // Fail closed: no fake sessions when Supabase is not wired.
    const gate = resolveAuthGate({
      configured: false,
      user: null,
      loginPath: options.loginPath,
      requestPath: request.nextUrl.pathname,
    });
    const url = request.nextUrl.clone();
    url.pathname = gate.ok ? request.nextUrl.pathname : gate.path;
    if (!gate.ok && gate.error) url.searchParams.set("error", gate.error);
    if (!gate.ok && gate.next) url.searchParams.set("next", gate.next);
    return NextResponse.redirect(url);
  }

  const supabase = createServerClient(options.config.url!, options.config.anonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = nextPassthrough(request, requestHeaders);
        for (const { name, value, options: cookieOptions } of cookiesToSet) {
          response.cookies.set(name, value, cookieOptions);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let onboardingComplete = true;
  if (user && options.requireOnboarding) {
    onboardingComplete = await readOnboardingComplete(supabase, user.id);
  }

  const gate = resolveAuthGate({
    configured: true,
    user: user
      ? { id: user.id, email_confirmed_at: user.email_confirmed_at }
      : null,
    requireEmailVerified: options.requireEmailVerified,
    requireOnboarding: options.requireOnboarding,
    onboardingComplete,
    loginPath: options.loginPath,
    verifyEmailPath: options.verifyEmailPath,
    onboardingPath: options.onboardingPath,
    requestPath: request.nextUrl.pathname,
  });

  if (!gate.ok || !user) {
    const url = request.nextUrl.clone();
    url.pathname = gate.ok ? (options.loginPath ?? "/login") : gate.path;
    if (!gate.ok && gate.error) url.searchParams.set("error", gate.error);
    if (!gate.ok && gate.next) url.searchParams.set("next", gate.next);
    return NextResponse.redirect(url);
  }

  if (options.requirePlatformAdmin) {
    const isAdmin = await readPlatformAdmin(supabase, user.id);
    if (!isAdmin) {
      return new NextResponse(
        JSON.stringify({ error: "forbidden", message: "Platform admin required." }),
        { status: 403, headers: { "content-type": "application/json" } },
      );
    }
  }

  if (options.requireMfaAal2) {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (!hasAdminMfaAssurance(aal?.currentLevel)) {
      const url = request.nextUrl.clone();
      url.pathname = options.mfaPath ?? "/mfa";
      url.searchParams.set("next", safeRedirectPath(request.nextUrl.pathname, "/privileged"));
      return NextResponse.redirect(url);
    }
  }

  return response;
}
