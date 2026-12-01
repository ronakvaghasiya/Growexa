import { createServiceRoleClient } from "@growexa/auth/supabase/server";
import { scoreLead } from "@/lib/crm/lead-scoring";
import {
  rateLimitHeaders,
  rateLimitKey,
  takeRateLimitToken,
} from "@/lib/crm/rate-limit";
import {
  sha256Hex,
  validateIngestPayload,
  verifyIngestSignature,
} from "@/lib/crm/lead-webhook";
import { getDashboardSupabaseConfig, dashboardSupabaseReady } from "@/lib/supabase";

export const runtime = "nodejs";

function json(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, { status, headers });
}

export async function POST(request: Request) {
  if (!dashboardSupabaseReady()) {
    return json({ ok: false, error: "supabase_unconfigured" }, 503);
  }

  const orgId = request.headers.get("x-growexa-org-id")?.trim();
  const signature = request.headers.get("x-growexa-signature");
  const idempotencyKey = request.headers.get("x-growexa-idempotency-key")?.trim();

  if (!orgId || !idempotencyKey) {
    return json({ ok: false, error: "missing_headers" }, 400);
  }
  if (idempotencyKey.length > 160) {
    return json({ ok: false, error: "idempotency_key_too_long" }, 400);
  }

  const bodyText = await request.text();
  if (bodyText.length > 32_000) {
    return json({ ok: false, error: "payload_too_large" }, 413);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(bodyText);
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  const validated = validateIngestPayload(parsedJson);
  if (!validated.ok) {
    return json({ ok: false, error: validated.error }, 400);
  }

  const config = getDashboardSupabaseConfig();
  if (!config.serviceRoleKey) {
    return json({ ok: false, error: "service_role_unconfigured" }, 503);
  }

  let supabase;
  try {
    supabase = createServiceRoleClient(config);
  } catch {
    return json({ ok: false, error: "service_role_unconfigured" }, 503);
  }

  const { data: credentials, error: credError } = await supabase
    .from("lead_ingest_credentials")
    .select("id, secret_hash, rate_limit_per_minute")
    .eq("organization_id", orgId)
    .eq("active", true);

  if (credError || !credentials || credentials.length === 0) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  const providedSecretHeader = request.headers.get("x-growexa-ingest-secret");
  let matched:
    | { id: string; secret_hash: string; rate_limit_per_minute: number; plaintext?: string }
    | null = null;

  // Prefer HMAC signature; fall back to raw secret header for form posts (still hashed compare).
  for (const cred of credentials) {
    if (providedSecretHeader && sha256Hex(providedSecretHeader) === cred.secret_hash) {
      matched = { ...cred, plaintext: providedSecretHeader };
      break;
    }
  }

  if (!matched && signature) {
    // Without plaintext we cannot verify HMAC from hash alone — require secret header OR
    // env-mapped secret for ops. Attempt env LEAD_INGEST_SECRET_<org> pattern only if set.
    const envSecret =
      process.env[`LEAD_INGEST_SECRET_${orgId.replace(/-/g, "").toUpperCase()}`] ||
      process.env.LEAD_INGEST_SECRET;
    if (envSecret && credentials.some((c) => c.secret_hash === sha256Hex(envSecret))) {
      if (verifyIngestSignature({ secret: envSecret, body: bodyText, signatureHeader: signature })) {
        matched = {
          id: credentials[0]!.id,
          secret_hash: sha256Hex(envSecret),
          rate_limit_per_minute: credentials[0]!.rate_limit_per_minute,
          plaintext: envSecret,
        };
      }
    }
  }

  if (!matched && providedSecretHeader) {
    // already checked
  }

  if (!matched) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  if (signature && matched.plaintext) {
    if (!verifyIngestSignature({ secret: matched.plaintext, body: bodyText, signatureHeader: signature })) {
      return json({ ok: false, error: "invalid_signature" }, 401);
    }
  }

  const limit = matched.rate_limit_per_minute ?? 60;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    null;
  const rl = takeRateLimitToken(
    rateLimitKey({
      scope: "lead-ingest",
      organizationId: orgId,
      credentialId: matched.id,
      ip: clientIp,
    }),
    limit,
  );
  if (!rl.allowed) {
    return json({ ok: false, error: "rate_limited" }, 429, rateLimitHeaders(rl));
  }

  const requestHash = sha256Hex(bodyText);
  const { data: existingReceipt } = await supabase
    .from("lead_ingest_receipts")
    .select("lead_id")
    .eq("organization_id", orgId)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (existingReceipt?.lead_id) {
    return json({ ok: true, leadId: existingReceipt.lead_id, deduped: true });
  }

  const v = validated.value;
  const score = scoreLead({
    status: "new",
    hasEmail: Boolean(v.email),
    hasPhone: Boolean(v.phone),
    hasSource: Boolean(v.source),
    hasConsent: Boolean(v.consent),
    hasNextAction: false,
    notesLength: v.notes?.length ?? 0,
  });

  const insertPayload = {
    organization_id: orgId,
    full_name: v.full_name ?? null,
    email: v.email ?? null,
    phone: v.phone ?? null,
    source: v.source || "webhook",
    notes: v.notes ?? null,
    external_id: v.external_id ?? null,
    status: "new" as const,
    consent_at: v.consent ? new Date().toISOString() : null,
    consent_source: v.consent ? "ingest_webhook" : null,
    score: score.total,
    score_breakdown: score,
  };

  // External id dedupe
  if (v.external_id) {
    const { data: byExternal } = await supabase
      .from("leads")
      .select("id")
      .eq("organization_id", orgId)
      .eq("external_id", v.external_id)
      .maybeSingle();
    if (byExternal?.id) {
      await supabase.from("lead_ingest_receipts").upsert(
        {
          organization_id: orgId,
          idempotency_key: idempotencyKey,
          lead_id: byExternal.id,
          request_hash: requestHash,
        },
        { onConflict: "organization_id,idempotency_key" },
      );
      return json({ ok: true, leadId: byExternal.id, deduped: true });
    }
  }

  const { data: lead, error: insertError } = await supabase
    .from("leads")
    .insert(insertPayload)
    .select("id")
    .single();

  if (insertError || !lead) {
    // Unique violation on external_id
    if (insertError?.code === "23505") {
      return json({ ok: true, deduped: true }, 200);
    }
    return json({ ok: false, error: "persist_failed" }, 500);
  }

  await supabase.from("lead_ingest_receipts").insert({
    organization_id: orgId,
    idempotency_key: idempotencyKey,
    lead_id: lead.id,
    request_hash: requestHash,
  });

  await supabase.from("lead_activities").insert({
    organization_id: orgId,
    lead_id: lead.id,
    event_type: "lead_ingested",
    body: "Lead captured via signed ingest",
    metadata: { source: insertPayload.source },
  });

  await supabase
    .from("lead_ingest_credentials")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", matched.id);

  return json({ ok: true, leadId: lead.id, deduped: false }, 201);
}
