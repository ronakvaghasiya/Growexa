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

  // Peek event id after signature verify only — first pass without DB for signature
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
      try {
        supabase = createServiceRoleClient(config);
        const { data } = await supabase
          .from("billing_payment_events")
          .select("id")
          .eq("provider", "razorpay")
          .eq("provider_event_id", preliminary.providerEventId)
          .maybeSingle();
        alreadySeen = Boolean(data?.id);
      } catch {
        supabase = null;
      }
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
    try {
      await supabase.from("billing_payment_events").insert({
        organization_id: result.organizationId,
        provider: "razorpay",
        provider_event_id: result.providerEventId,
        event_type: result.eventType,
        status: "received",
        payload_hash: result.payloadHash,
        payload: JSON.parse(rawBody) as Record<string, unknown>,
      });
    } catch {
      // Unique violation → treat as duplicate
      return Response.json({ ok: true, status: "duplicate", providerEventId: result.providerEventId });
    }
  }

  const reconciliation = result.shouldReconcile
    ? reconcileSubscriptionStatus(result.eventType)
    : { status: null, revokeEntitlement: false };

  if (supabase && result.shouldReconcile) {
    try {
      await supabase
        .from("billing_payment_events")
        .update({
          status: "processed",
          processed_at: new Date().toISOString(),
        })
        .eq("provider", "razorpay")
        .eq("provider_event_id", result.providerEventId);
    } catch {
      // best-effort mark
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
