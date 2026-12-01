import { NextResponse } from "next/server";
import { hasAdminMfaAssurance } from "@growexa/auth";
import { adminSupabaseReady, createAdminSupabase } from "@/lib/supabase";

/** Direct API access — unauthenticated / unauthorized / non-MFA denied */
export async function GET() {
  if (!adminSupabaseReady()) {
    return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  }
  const supabase = await createAdminSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: admin } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .maybeSingle();

  if (!admin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!hasAdminMfaAssurance(aal?.currentLevel)) {
    return NextResponse.json({ error: "mfa_required" }, { status: 403 });
  }

  return NextResponse.json({ user: { id: user.id, email: user.email }, aal: aal?.currentLevel });
}
