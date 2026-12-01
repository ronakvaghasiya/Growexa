import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import { applyDeletion, parseDeletionSignedRequest } from "@/lib/instagram/deletion";
import { dashboardSupabaseReady, getDashboardSupabaseConfig } from "@/lib/supabase";

export const runtime = "nodejs";

/**
 * Meta data deletion + deauthorize callback.
 * Returns confirmation code URL per Meta expectations when possible.
 */
export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  let signedRequest: string | null = null;

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const form = await request.formData();
    const value = form.get("signed_request");
    signedRequest = typeof value === "string" ? value : null;
  } else {
    try {
      const json = (await request.json()) as { signed_request?: string };
      signedRequest = json.signed_request ?? null;
    } catch {
      signedRequest = null;
    }
  }

  const parsed = parseDeletionSignedRequest(signedRequest, process.env.META_APP_SECRET);
  if (!parsed.ok) {
    return Response.json({ ok: false, error: parsed.errorCode }, { status: 400 });
  }

  const record = applyDeletion(null, parsed, null);
  const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";
  const statusUrl = `${origin.replace(/\/$/, "")}/api/instagram/data-deletion?code=${record.confirmationCode}`;

  if (dashboardSupabaseReady() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createServiceRoleClient(getDashboardSupabaseConfig());
      await admin.from("ig_deletion_requests").insert({
        confirmation_code: record.confirmationCode,
        ig_user_id: record.igUserId,
        status: "received",
        request_hash: record.requestHash,
      });
      // Wipe tokens for matching ig_user_id when present
      await admin
        .from("ig_accounts")
        .update({
          status: "revoked",
          token_ciphertext: null,
          token_iv: null,
          token_tag: null,
          token_expires_at: null,
          disconnected_at: new Date().toISOString(),
        })
        .eq("ig_user_id", parsed.igUserId);
    } catch {
      // Still return confirmation — Meta expects 200 with code
    }
  }

  return Response.json({
    url: statusUrl,
    confirmation_code: record.confirmationCode,
  });
}

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  if (!code) {
    return Response.json({ ok: false, error: "missing_code" }, { status: 400 });
  }

  if (!dashboardSupabaseReady() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json({
      ok: true,
      confirmation_code: code,
      status: "received",
      note: "Supabase unconfigured — status tracked when DB available",
    });
  }

  const admin = createServiceRoleClient(getDashboardSupabaseConfig());
  const { data } = await admin
    .from("ig_deletion_requests")
    .select("status, completed_at, retention_exception")
    .eq("confirmation_code", code)
    .maybeSingle();

  return Response.json({
    ok: true,
    confirmation_code: code,
    status: data?.status ?? "unknown",
    completed_at: data?.completed_at ?? null,
    retention_exception: data?.retention_exception ?? null,
  });
}
