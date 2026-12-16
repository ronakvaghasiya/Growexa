import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import {
  exchangeOAuthCode,
  sanitizeOAuthRedirect,
  validateOAuthCallback,
  type OAuthStateRecord,
} from "@/lib/instagram/oauth";
import { encryptAccessToken } from "@/lib/instagram/tokens";
import { APPROVED_IG_SCOPES } from "@/lib/instagram/scopes";
import { isInstagramLiveSendAllowed } from "@/lib/instagram/gates";
import { dashboardSupabaseReady, getDashboardSupabaseConfig } from "@/lib/supabase";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || url.origin;
  const fail = (code: string) =>
    NextResponse.redirect(new URL(`/app/settings/connected-accounts?error=${code}`, origin));

  if (!dashboardSupabaseReady() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail("supabase_unconfigured");
  }

  const admin = createServiceRoleClient(getDashboardSupabaseConfig());
  const stateParam = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");

  let stored: OAuthStateRecord | null = null;
  if (stateParam) {
    const { data } = await admin
      .from("ig_oauth_states")
      .select("state, organization_id, actor_user_id, redirect_to, expires_at, consumed_at")
      .eq("state", stateParam)
      .maybeSingle();
    if (data) {
      stored = {
        state: data.state,
        organizationId: data.organization_id,
        actorUserId: data.actor_user_id,
        redirectTo: data.redirect_to,
        expiresAt: new Date(data.expires_at).getTime(),
        consumedAt: data.consumed_at ? new Date(data.consumed_at).getTime() : null,
      };
    }
  }

  const validated = validateOAuthCallback({
    state: stateParam,
    code,
    error,
    stored,
  });
  if (!validated.ok) {
    return fail(validated.errorCode);
  }

  const { data: consumedRows, error: consumeError } = await admin
    .from("ig_oauth_states")
    .update({ consumed_at: new Date().toISOString() })
    .eq("state", stateParam!)
    .is("consumed_at", null)
    .select("state");
  if (consumeError || !consumedRows?.length) {
    return fail("oauth_state_replay");
  }

  const redirectUri = `${origin.replace(/\/$/, "")}/api/instagram/oauth/callback`;
  const exchanged = await exchangeOAuthCode(
    { code: validated.code, redirectUri },
    { dryRun: !isInstagramLiveSendAllowed() },
  );
  if (!exchanged.ok) {
    return fail(exchanged.errorCode);
  }

  if (!process.env.IG_TOKEN_ENCRYPTION_KEY) {
    return fail("encryption_unconfigured");
  }

  let encrypted;
  try {
    encrypted = encryptAccessToken(exchanged.accessToken);
  } catch {
    return fail("encryption_failed");
  }

  // Without a live Graph profile call we store a pending identity placeholder — never fake "connected"
  const igUserId = `pending:${validated.organizationId}:${Date.now()}`;
  const { error: upsertError } = await admin.from("ig_accounts").upsert(
    {
      organization_id: validated.organizationId,
      ig_user_id: igUserId,
      username: null,
      status: isInstagramLiveSendAllowed() ? "pending" : "pending",
      scopes: [...APPROVED_IG_SCOPES],
      token_ciphertext: encrypted.ciphertext,
      token_iv: encrypted.iv,
      token_tag: encrypted.tag,
      token_expires_at: new Date(Date.now() + exchanged.expiresIn * 1000).toISOString(),
      connected_at: new Date().toISOString(),
      last_error_code: isInstagramLiveSendAllowed() ? null : "app_review_pending",
    },
    { onConflict: "organization_id,ig_user_id" },
  );

  if (upsertError) {
    return fail("account_persist_failed");
  }

  const dest = sanitizeOAuthRedirect(validated.redirectTo);
  const q = isInstagramLiveSendAllowed() ? "ig_pending=1" : "ig_gated=1";
  return NextResponse.redirect(new URL(`${dest}?${q}`, origin));
}
