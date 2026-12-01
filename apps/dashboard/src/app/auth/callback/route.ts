import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@growexa/auth";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeRedirectPath(url.searchParams.get("next"), "/app");

  if (!dashboardSupabaseReady()) {
    return NextResponse.redirect(new URL("/login?error=supabase_unconfigured", url.origin));
  }

  if (code) {
    const supabase = await createDashboardSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(new URL("/login?error=auth_callback_denied", url.origin));
    }
  } else if (url.searchParams.get("error")) {
    return NextResponse.redirect(new URL("/login?error=auth_callback_denied", url.origin));
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
