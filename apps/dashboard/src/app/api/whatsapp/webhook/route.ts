import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import { rateLimitKey, rateLimitedJsonResponse, takeRateLimitToken } from "@growexa/security/rate-limit";
import { evaluateWhatsAppGates } from "@/lib/whatsapp/gates";
import {
  ingestWebhookEvent,
  normalizeWhatsAppPayload,
  verifyWebhookChallenge,
} from "@/lib/whatsapp/webhooks";
import { detectOptOutKeyword, recordOptOut } from "@/lib/whatsapp/consent";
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
  const gates = evaluateWhatsAppGates();
  if (!gates.appConfigured) {
    return Response.json({ ok: false, error: "meta_unconfigured" }, { status: 503 });
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = takeRateLimitToken(
    rateLimitKey({ scope: "wa-webhook", ip: clientIp }),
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

  const events = normalizeWhatsAppPayload(parsed);
  const primaryId = events[0]?.providerEventId ?? null;

  let alreadySeen = false;
  let supabase: ReturnType<typeof createServiceRoleClient> | null = null;

  if (dashboardSupabaseReady()) {
    const config = getDashboardSupabaseConfig();
    if (config.serviceRoleKey) {
      try {
        supabase = createServiceRoleClient(config);
        if (primaryId) {
          const { data } = await supabase
            .from("wa_webhook_events")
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

  if (supabase && decision.status === "accepted") {
    await supabase.from("wa_webhook_events").upsert(
      {
        provider_event_id: decision.providerEventId,
        event_type: events[0]?.kind ?? "unknown",
        request_hash: decision.requestHash,
        status: "received",
        payload_summary: { kinds: events.map((e) => e.kind) },
      },
      { onConflict: "provider_event_id" },
    );

    // Opt-out keyword handling — no outbound reply here (fail-closed live send)
    for (const event of events) {
      if (event.kind === "inbound_message" && detectOptOutKeyword(event.text)) {
        // Consent rows need org resolution via phone_number_id — best-effort when account known
        const { data: account } = await supabase
          .from("wa_accounts")
          .select("organization_id")
          .eq("phone_number_id", event.phoneNumberId)
          .eq("status", "connected")
          .maybeSingle();
        if (account?.organization_id) {
          const opt = recordOptOut({
            organizationId: account.organization_id,
            waUserId: event.waUserId,
            source: "keyword",
            evidence: "stop_keyword",
          });
          if (opt.ok) {
            await supabase.from("wa_consent").upsert(
              {
                organization_id: opt.record.organizationId,
                wa_user_id: opt.record.waUserId,
                status: opt.record.status,
                source: opt.record.source,
                evidence: opt.record.evidence,
                opted_out_at: new Date(opt.record.optedOutAt!).toISOString(),
              },
              { onConflict: "organization_id,wa_user_id" },
            );
          }
        }
      }
    }
  }

  return Response.json(
    { ok: true, status: decision.status, events: events.length },
    { status: 200 },
  );
}
