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
    requireOnboarding: true,
    onboardingPath: "/onboarding",
    verifyEmailPath: "/verify-email",
  });
}

export const config = {
  matcher: ["/app/:path*"],
};
