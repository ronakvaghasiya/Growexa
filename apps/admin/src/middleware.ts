import { type NextRequest } from "next/server";
import { updateSessionAndAuthorize } from "@growexa/auth/supabase/middleware";

export async function middleware(request: NextRequest) {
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
  matcher: ["/privileged/:path*"],
};
