import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, type SupabasePublicConfig } from "../config";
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

export async function updateSessionAndAuthorize(
  request: NextRequest,
  options: MiddlewareGateOptions,
): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured(options.config)) {
    // Fail closed: no fake sessions when Supabase is not wired.
    const url = request.nextUrl.clone();
    url.pathname = options.loginPath ?? "/login";
    url.searchParams.set("error", "supabase_unconfigured");
    url.searchParams.set("next", request.nextUrl.pathname);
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
        response = NextResponse.next({ request });
        for (const { name, value, options: cookieOptions } of cookiesToSet) {
          response.cookies.set(name, value, cookieOptions);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = options.loginPath ?? "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  if (options.requireEmailVerified !== false && !user.email_confirmed_at) {
    const url = request.nextUrl.clone();
    url.pathname = options.verifyEmailPath ?? "/verify-email";
    return NextResponse.redirect(url);
  }

  if (options.requireOnboarding) {
    const done = await readOnboardingComplete(supabase, user.id);
    if (!done) {
      const url = request.nextUrl.clone();
      url.pathname = options.onboardingPath ?? "/onboarding";
      return NextResponse.redirect(url);
    }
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
