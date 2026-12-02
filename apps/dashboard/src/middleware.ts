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

function dashboardCspOptions(): SecurityHeadersOptions {
  const supabaseHost = supabaseOrigin();
  return {
    app: "dashboard",
    connectSrcExtra: [supabaseHost, "https://*.supabase.co", "wss://*.supabase.co"].filter(
      Boolean,
    ),
    imgSrcExtra: ["https://*.fbcdn.net", "https://*.cdninstagram.com"],
  };
}

export async function middleware(request: NextRequest) {
  const { csp, requestHeaders } = prepareCspMiddlewareHeaders(
    request.headers,
    dashboardCspOptions(),
  );

  const isProtected = request.nextUrl.pathname.startsWith("/app");

  const response = isProtected
    ? await updateSessionAndAuthorize(request, {
        config: {
          url: process.env.NEXT_PUBLIC_SUPABASE_URL,
          anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        },
        loginPath: "/login",
        requireEmailVerified: true,
        requireOnboarding: true,
        onboardingPath: "/onboarding",
        verifyEmailPath: "/verify-email",
        requestHeaders,
      })
    : NextResponse.next({ request: { headers: requestHeaders } });

  attachCspHeader(response.headers, csp);
  return response;
}

export const config = {
  matcher: [
    /*
     * CSP nonce on all document/API routes; skip static assets + Next internals.
     * Prefetch requests still get CSP but Next docs allow skipping — keep simple.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
