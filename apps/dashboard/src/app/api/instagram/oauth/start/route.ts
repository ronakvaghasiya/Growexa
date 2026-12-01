import { NextResponse, type NextRequest } from "next/server";
import { startInstagramOAuth } from "@/lib/instagram/oauth";
import { createDashboardSupabase, dashboardSupabaseReady } from "@/lib/supabase";
import { WORKSPACE_COOKIE } from "@/lib/workspace";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!dashboardSupabaseReady()) {
    return NextResponse.redirect(
      new URL("/app/settings/connected-accounts?error=supabase_unconfigured", request.url),
    );
  }

  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login?next=%2Fapp%2Fsettings%2Fconnected-accounts", request.url));
  }

  const orgId = request.cookies.get(WORKSPACE_COOKIE)?.value;
  if (!orgId) {
    return NextResponse.redirect(
      new URL("/app/settings/connected-accounts?error=workspace_required", request.url),
    );
  }

  const { data: membership } = await supabase
    .from("organization_memberships")
    .select("role")
    .eq("organization_id", orgId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
    return NextResponse.redirect(
      new URL("/app/settings/connected-accounts?error=forbidden", request.url),
    );
  }

  const redirectTo = new URL(request.url).searchParams.get("redirect");
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const started = startInstagramOAuth({
    organizationId: orgId,
    actorUserId: user.id,
    appOrigin: origin,
    redirectTo,
  });

  if (!started.ok || !started.record) {
    const code = started.ok ? "oauth_failed" : started.errorCode;
    return NextResponse.redirect(
      new URL(`/app/settings/connected-accounts?error=${code}`, request.url),
    );
  }

  // Persist state when service role available; otherwise fail closed
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    return NextResponse.redirect(
      new URL("/app/settings/connected-accounts?error=service_role_unconfigured", request.url),
    );
  }

  const { createServiceRoleClient } = await import("@growexa/auth/supabase/server");
  const { getDashboardSupabaseConfig } = await import("@/lib/supabase");
  const admin = createServiceRoleClient(getDashboardSupabaseConfig());
  const { error } = await admin.from("ig_oauth_states").insert({
    state: started.record.state,
    organization_id: started.record.organizationId,
    actor_user_id: started.record.actorUserId,
    redirect_to: started.record.redirectTo,
    expires_at: new Date(started.record.expiresAt).toISOString(),
  });

  if (error) {
    return NextResponse.redirect(
      new URL("/app/settings/connected-accounts?error=state_persist_failed", request.url),
    );
  }

  return NextResponse.redirect(started.authorizeUrl);
}
