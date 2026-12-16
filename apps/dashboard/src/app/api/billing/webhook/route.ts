import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import { rateLimitKey, rateLimitedJsonResponse, takeRateLimitToken } from "@growexa/security/rate-limit";
import { ingestRazorpayWebhook, reconcileSubscriptionStatus } from "@growexa/billing/webhooks";
import { evaluateBillingGates } from "@growexa/billing/gates";
import { dashboardSupabaseReady, getDashboardSupabaseConfig } from "@/lib/supabase";

export const runtime = "nodejs";

/**
 * Razorpay webhook — verify signature on raw body, persist event, then reconcile.
 * Fail-closed without webhook secret. Never grants entitlements from unsigned payloads.
 */
export async function POST(request: Request) {
  const gates = evaluateBillingGates();
  if (!gates.webhookSecretConfigured) {
    return Response.json({ ok: false, error: "webhook_unconfigured" }, { status: 503 });
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = takeRateLimitToken(rateLimitKey({ scope: "billing-webhook", ip: clientIp }), 120);
  if (!rl.allowed) return rateLimitedJsonResponse(rl);

  const rawBody = await request.text();
  if (rawBody.length > 512_000) {
    return Response.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }

  const signatureHeader = request.headers.get("x-razorpay-signature");
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();

  let alreadySeen = false;
  let supabase: ReturnType<typeof createServiceRoleClient> | null = null;

  const preliminary = ingestRazorpayWebhook({
    rawBody,
    signatureHeader,
    webhookSecret,
    alreadySeen: false,
  });
  if (!preliminary.ok) {
    return Response.json({ ok: false, error: preliminary.errorCode }, { status: preliminary.status });
  }

  if (dashboardSupabaseReady()) {
    const config = getDashboardSupabaseConfig();
    if (config.serviceRoleKey) {
      supabase = createServiceRoleClient(config);
      const { data, error: peekError } = await supabase
        .from("billing_payment_events")
        .select("id")
        .eq("provider", "razorpay")
        .eq("provider_event_id", preliminary.providerEventId)
        .maybeSingle();
      if (peekError) {
        return Response.json({ ok: false, error: "event_lookup_failed" }, { status: 500 });
      }
      alreadySeen = Boolean(data?.id);
    }
  }

  const result = ingestRazorpayWebhook({
    rawBody,
    signatureHeader,
    webhookSecret,
    alreadySeen,
  });
  if (!result.ok) {
    return Response.json({ ok: false, error: result.errorCode }, { status: result.status });
  }

  if (result.status === "duplicate") {
    return Response.json({ ok: true, status: "duplicate", providerEventId: result.providerEventId });
  }

  if (supabase) {
    const { error: insertError } = await supabase.from("billing_payment_events").insert({
      organization_id: result.organizationId,
      provider: "razorpay",
      provider_event_id: result.providerEventId,
      event_type: result.eventType,
      status: "received",
      payload_hash: result.payloadHash,
      payload: JSON.parse(rawBody) as Record<string, unknown>,
    });
    if (insertError) {
      if (insertError.code === "23505") {
        return Response.json({
          ok: true,
          status: "duplicate",
          providerEventId: result.providerEventId,
        });
      }
      return Response.json({ ok: false, error: "event_persist_failed" }, { status: 500 });
    }
  }

  const reconciliation = result.shouldReconcile
    ? reconcileSubscriptionStatus(result.eventType)
    : { status: null, revokeEntitlement: false };

  if (supabase && result.shouldReconcile && reconciliation.status && result.organizationId) {
    const { error: subUpdateError } = await supabase
      .from("billing_subscriptions")
      .update({
        status: reconciliation.status,
        ...(reconciliation.revokeEntitlement ? { cancel_at_period_end: true } : {}),
      })
      .eq("organization_id", result.organizationId)
      .eq("provider", "razorpay");

    if (subUpdateError) {
      const { error: markFailed } = await supabase
        .from("billing_payment_events")
        .update({
          status: "failed",
          error_code: "subscription_reconcile_failed",
          processed_at: new Date().toISOString(),
        })
        .eq("provider", "razorpay")
        .eq("provider_event_id", result.providerEventId);
      if (markFailed) {
        return Response.json({ ok: false, error: "reconcile_and_mark_failed" }, { status: 500 });
      }
      return Response.json({ ok: false, error: "subscription_reconcile_failed" }, { status: 500 });
    }

    if (reconciliation.revokeEntitlement) {
      const { error: entError } = await supabase
        .from("billing_entitlements")
        .update({ active: false })
        .eq("organization_id", result.organizationId)
        .eq("active", true);
      if (entError) {
        return Response.json({ ok: false, error: "entitlement_revoke_failed" }, { status: 500 });
      }
    }
  }

  if (supabase && result.shouldReconcile) {
    const { error: markError } = await supabase
      .from("billing_payment_events")
      .update({
        status: "processed",
        processed_at: new Date().toISOString(),
      })
      .eq("provider", "razorpay")
      .eq("provider_event_id", result.providerEventId);
    if (markError) {
      return Response.json({ ok: false, error: "event_mark_failed" }, { status: 500 });
    }
  }

  return Response.json({
    ok: true,
    status: "accepted",
    providerEventId: result.providerEventId,
    eventType: result.eventType,
    reconciliation,
  });
}
