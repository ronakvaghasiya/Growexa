import { NextResponse } from "next/server";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";

/** Direct API access check — unauthenticated → 401 */
export async function GET() {
  if (!dashboardSupabaseReady()) {
    return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  }
  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!user.email_confirmed_at) {
    return NextResponse.json({ error: "email_unverified" }, { status: 403 });
  }
  return NextResponse.json({
    user: { id: user.id, email: user.email },
  });
}
