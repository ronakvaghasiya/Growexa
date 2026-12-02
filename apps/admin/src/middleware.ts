import {
  attachCspHeader,
  prepareCspMiddlewareHeaders,
  type SecurityHeadersOptions,
} from "@growexa/security/headers";
import { type NextRequest, NextResponse } from "next/server";
import { updateSessionAndAuthorize } from "@growexa/auth/supabase/middleware";

function supabaseOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return "";
  try {
    return new URL(raw).origin;
  } catch {
    return "";
  }
}

function adminCspOptions(): SecurityHeadersOptions {
  const supabaseHost = supabaseOrigin();
  return {
    app: "admin",
    connectSrcExtra: [supabaseHost, "https://*.supabase.co", "wss://*.supabase.co"].filter(
      Boolean,
    ),
  };
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { csp, requestHeaders } = prepareCspMiddlewareHeaders(
    request.headers,
    adminCspOptions(),
  );

  if (pathname === "/privileged" || pathname.startsWith("/privileged/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/privileged/, "/admin") || "/admin";
    const redirect = NextResponse.redirect(url);
    attachCspHeader(redirect.headers, csp);
    return redirect;
  }

  const needsAuth =
    pathname.startsWith("/admin") ||
    pathname === "/privileged" ||
    pathname.startsWith("/privileged/");

  const response = needsAuth
    ? await updateSessionAndAuthorize(request, {
        config: {
          url: process.env.NEXT_PUBLIC_SUPABASE_URL,
          anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        },
        loginPath: "/login",
        requireEmailVerified: true,
        requireOnboarding: false,
        requirePlatformAdmin: true,
        requireMfaAal2: true,
        mfaPath: "/mfa",
        requestHeaders,
      })
    : NextResponse.next({ request: { headers: requestHeaders } });

  attachCspHeader(response.headers, csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
