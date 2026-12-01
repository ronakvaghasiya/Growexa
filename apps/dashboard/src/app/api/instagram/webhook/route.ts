import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import { rateLimitKey, rateLimitedJsonResponse, takeRateLimitToken } from "@growexa/security/rate-limit";
import { evaluateMetaGates } from "@/lib/instagram/gates";
import {
  ingestWebhookEvent,
  normalizeWebhookPayload,
  verifyWebhookChallenge,
} from "@/lib/instagram/webhooks";
import { dashboardSupabaseReady, getDashboardSupabaseConfig } from "@/lib/supabase";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const result = verifyWebhookChallenge({
    mode: url.searchParams.get("hub.mode"),
    verifyToken: url.searchParams.get("hub.verify_token"),
    challenge: url.searchParams.get("hub.challenge"),
  });
  if (!result.ok) {
    return new Response("forbidden", { status: 403 });
  }
  return new Response(result.challenge, {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

export async function POST(request: Request) {
  const gates = evaluateMetaGates();
  if (!gates.appConfigured) {
    return Response.json({ ok: false, error: "meta_unconfigured" }, { status: 503 });
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = takeRateLimitToken(
    rateLimitKey({ scope: "ig-webhook", ip: clientIp }),
    120,
  );
  if (!rl.allowed) {
    return rateLimitedJsonResponse(rl);
  }

  const rawBody = await request.text();
  if (rawBody.length > 512_000) {
    return Response.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const events = normalizeWebhookPayload(parsed);
  const primaryId = events[0]?.providerEventId ?? null;

  // Fast ack path: validate signature first
  // Dedup lookup only when Supabase ready — otherwise still ack after signature check in-memory
  let alreadySeen = false;
  let supabase: ReturnType<typeof createServiceRoleClient> | null = null;

  if (dashboardSupabaseReady()) {
    const config = getDashboardSupabaseConfig();
    if (config.serviceRoleKey) {
      try {
        supabase = createServiceRoleClient(config);
        if (primaryId) {
          const { data } = await supabase
            .from("ig_webhook_events")
            .select("id")
            .eq("provider_event_id", primaryId)
            .maybeSingle();
          alreadySeen = Boolean(data?.id);
        }
      } catch {
        supabase = null;
      }
    }
  }

  const decision = ingestWebhookEvent({
    rawBody,
    signatureHeader: request.headers.get("x-hub-signature-256"),
    appSecret: process.env.META_APP_SECRET,
    providerEventId: primaryId,
    alreadySeen,
  });

  if (!decision.ok) {
    return Response.json({ ok: false, error: decision.errorCode }, { status: decision.status });
  }

  // Acknowledge promptly — durable write best-effort
  if (supabase && decision.status === "accepted") {
    await supabase.from("ig_webhook_events").upsert(
      {
        provider_event_id: decision.providerEventId,
        event_type: events[0]?.kind ?? "unknown",
        request_hash: decision.requestHash,
        status: decision.status === "accepted" ? "received" : "duplicate",
        payload_summary: { kinds: events.map((e) => e.kind) },
      },
      { onConflict: "provider_event_id" },
    );
  }

  return Response.json(
    { ok: true, status: decision.status, events: events.length },
    { status: 200 },
  );
}
