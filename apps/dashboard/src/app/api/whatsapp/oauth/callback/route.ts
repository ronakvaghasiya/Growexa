import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import {
  sanitizeOAuthRedirect,
  validateOAuthCallback,
  type OAuthStateRecord,
} from "@/lib/whatsapp/connection";
import { encryptAccessToken } from "@/lib/whatsapp/tokens";
import { APPROVED_WA_SCOPES } from "@/lib/whatsapp/scopes";
import { isWhatsAppLiveSendAllowed, waEncryptionKey } from "@/lib/whatsapp/gates";
import { sha256Hex } from "@/lib/whatsapp/crypto";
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
      .from("wa_oauth_states")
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
    .from("wa_oauth_states")
    .update({ consumed_at: new Date().toISOString() })
    .eq("state", stateParam!)
    .is("consumed_at", null)
    .select("state");
  if (consumeError || !consumedRows?.length) {
    return fail("oauth_state_replay");
  }

  if (!waEncryptionKey()) {
    return fail("encryption_unconfigured");
  }

  // Never invent a real Meta/WABA token — sandbox opaque marker until live gates clear
  const accessToken = isWhatsAppLiveSendAllowed()
    ? `pending_exchange_${sha256Hex(validated.code).slice(0, 24)}`
    : `sandbox_${sha256Hex(validated.code).slice(0, 24)}`;

  let encrypted;
  try {
    encrypted = encryptAccessToken(accessToken);
  } catch {
    return fail("encryption_failed");
  }

  const phoneNumberId = `pending:${validated.organizationId}:${Date.now()}`;
  const { error: upsertError } = await admin.from("wa_accounts").upsert(
    {
      organization_id: validated.organizationId,
      waba_id: `pending_waba:${validated.organizationId}`,
      phone_number_id: phoneNumberId,
      display_phone: null,
      display_name: null,
      status: "pending",
      scopes: [...APPROVED_WA_SCOPES],
      token_ciphertext: encrypted.ciphertext,
      token_iv: encrypted.iv,
      token_tag: encrypted.tag,
      token_expires_at: new Date(Date.now() + 3600_000).toISOString(),
      connected_at: new Date().toISOString(),
      last_error_code: isWhatsAppLiveSendAllowed() ? "waba_profile_pending" : "app_review_pending",
    },
    { onConflict: "organization_id,phone_number_id" },
  );

  if (upsertError) {
    return fail("account_persist_failed");
  }

  const redirectTo = sanitizeOAuthRedirect(validated.redirectTo);
  return NextResponse.redirect(new URL(`${redirectTo}?wa_connected=pending`, origin));
}
