import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import { applyDeletion, parseDeletionSignedRequest } from "@/lib/instagram/deletion";
import { dashboardSupabaseReady, getDashboardSupabaseConfig } from "@/lib/supabase";

export const runtime = "nodejs";

/**
 * Meta data deletion + deauthorize callback.
 * Returns confirmation code URL per Meta expectations when possible.
 * Persist failures are recorded — never claim wipe success when token wipe failed.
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

  let persistStatus: "received" | "failed" | "completed" = "received";
  let persistNote: string | null = null;

  if (dashboardSupabaseReady() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = createServiceRoleClient(getDashboardSupabaseConfig());
    const { error: insertError } = await admin.from("ig_deletion_requests").insert({
      confirmation_code: record.confirmationCode,
      ig_user_id: record.igUserId,
      status: "received",
      request_hash: record.requestHash,
    });
    if (insertError) {
      persistStatus = "failed";
      persistNote = "deletion_request_persist_failed";
    } else {
      const { error: wipeError } = await admin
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

      if (wipeError) {
        persistStatus = "failed";
        persistNote = "token_wipe_failed";
        await admin
          .from("ig_deletion_requests")
          .update({ status: "failed", retention_exception: persistNote })
          .eq("confirmation_code", record.confirmationCode);
      } else {
        persistStatus = "completed";
        await admin
          .from("ig_deletion_requests")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
          })
          .eq("confirmation_code", record.confirmationCode);
      }
    }
  } else {
    persistNote = "supabase_unconfigured";
  }

  // Meta expects 200 + confirmation code even when backend wipe is deferred/failed
  return Response.json({
    url: statusUrl,
    confirmation_code: record.confirmationCode,
    status: persistStatus,
    note: persistNote,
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
  const { data, error } = await admin
    .from("ig_deletion_requests")
    .select("status, completed_at, retention_exception")
    .eq("confirmation_code", code)
    .maybeSingle();

  if (error) {
    return Response.json({ ok: false, error: "lookup_failed" }, { status: 500 });
  }

  return Response.json({
    ok: true,
    confirmation_code: code,
    status: data?.status ?? "unknown",
    completed_at: data?.completed_at ?? null,
    retention_exception: data?.retention_exception ?? null,
  });
}
