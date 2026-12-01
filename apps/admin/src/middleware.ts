import { type NextRequest, NextResponse } from "next/server";
import { updateSessionAndAuthorize } from "@growexa/auth/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/privileged" || pathname.startsWith("/privileged/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/privileged/, "/admin") || "/admin";
    return NextResponse.redirect(url);
  }

  return updateSessionAndAuthorize(request, {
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
  });
}

export const config = {
  matcher: ["/admin/:path*", "/privileged", "/privileged/:path*"],
};
