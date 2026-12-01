import { hmacSha256Hex, safeEqualHex, sha256Hex } from "./crypto";
import { isMetaWebhookVerifyConfigured, type MetaEnv } from "./gates";

export type WebhookChallengeResult =
  | { ok: true; challenge: string }
  | { ok: false; errorCode: string };

export function verifyWebhookChallenge(
  query: {
    mode: string | null;
    verifyToken: string | null;
    challenge: string | null;
  },
  env: MetaEnv = process.env,
): WebhookChallengeResult {
  if (!isMetaWebhookVerifyConfigured(env)) {
    return { ok: false, errorCode: "verify_token_unconfigured" };
  }
  if (query.mode !== "subscribe") {
    return { ok: false, errorCode: "invalid_mode" };
  }
  if (!query.verifyToken || query.verifyToken !== env.META_WEBHOOK_VERIFY_TOKEN) {
    return { ok: false, errorCode: "verify_token_mismatch" };
  }
  if (!query.challenge) {
    return { ok: false, errorCode: "missing_challenge" };
  }
  return { ok: true, challenge: query.challenge };
}

/** Meta `X-Hub-Signature-256: sha256=<hex>` — shared with Instagram Cloud webhooks. */
export function verifyMetaSignature(input: {
  appSecret: string;
  rawBody: string | Buffer;
  signatureHeader: string | null;
}): boolean {
  if (!input.signatureHeader) return false;
  const provided = input.signatureHeader.replace(/^sha256=/i, "").trim().toLowerCase();
  const expected = hmacSha256Hex(input.appSecret, input.rawBody).toLowerCase();
  return safeEqualHex(provided, expected);
}

export type IngestDecision =
  | { ok: true; status: "accepted" | "duplicate"; providerEventId: string; requestHash: string }
  | { ok: false; errorCode: string; status: number };

export function ingestWebhookEvent(input: {
  rawBody: string;
  signatureHeader: string | null;
  appSecret: string | undefined;
  providerEventId: string | null;
  alreadySeen: boolean;
}): IngestDecision {
  if (!input.appSecret) {
    return { ok: false, errorCode: "meta_unconfigured", status: 503 };
  }
  if (
    !verifyMetaSignature({
      appSecret: input.appSecret,
      rawBody: input.rawBody,
      signatureHeader: input.signatureHeader,
    })
  ) {
    return { ok: false, errorCode: "invalid_signature", status: 401 };
  }
  const requestHash = sha256Hex(input.rawBody);
  const providerEventId = input.providerEventId?.trim();
  if (!providerEventId) {
    return { ok: false, errorCode: "missing_event_id", status: 400 };
  }
  if (input.alreadySeen) {
    return { ok: true, status: "duplicate", providerEventId, requestHash };
  }
  return { ok: true, status: "accepted", providerEventId, requestHash };
}

export type NormalizedWaEvent =
  | {
      kind: "inbound_message";
      providerEventId: string;
      phoneNumberId: string;
      waUserId: string;
      messageId: string;
      text: string;
      timestamp: number;
    }
  | {
      kind: "status";
      providerEventId: string;
      phoneNumberId: string;
      messageId: string;
      status: "sent" | "delivered" | "read" | "failed";
      timestamp: number;
    }
  | { kind: "unsupported"; providerEventId: string; reason: string };

/** Best-effort normalize WhatsApp Cloud API webhook payloads. */
export function normalizeWhatsAppPayload(raw: unknown): NormalizedWaEvent[] {
  if (!raw || typeof raw !== "object") return [];
  const body = raw as Record<string, unknown>;
  if (body.object !== "whatsapp_business_account" && body.object != null) {
    // Still attempt entry parse for sandbox fixtures without object field
  }
  const entries = Array.isArray(body.entry) ? body.entry : [];
  const out: NormalizedWaEvent[] = [];

  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const changes = Array.isArray((entry as Record<string, unknown>).changes)
      ? ((entry as Record<string, unknown>).changes as unknown[])
      : [];

    for (const change of changes) {
      if (!change || typeof change !== "object") continue;
      const c = change as Record<string, unknown>;
      const value =
        c.value && typeof c.value === "object" ? (c.value as Record<string, unknown>) : {};
      const metadata =
        value.metadata && typeof value.metadata === "object"
          ? (value.metadata as Record<string, unknown>)
          : {};
      const phoneNumberId = String(metadata.phone_number_id ?? "");

      const messages = Array.isArray(value.messages) ? value.messages : [];
      for (const msg of messages) {
        if (!msg || typeof msg !== "object") continue;
        const m = msg as Record<string, unknown>;
        const messageId = String(m.id ?? "");
        const textObj = m.text && typeof m.text === "object" ? (m.text as Record<string, unknown>) : null;
        const text = String(textObj?.body ?? m.body ?? "");
        const tsRaw = m.timestamp;
        const timestamp =
          typeof tsRaw === "string"
            ? Number(tsRaw) * (String(tsRaw).length <= 10 ? 1000 : 1)
            : typeof tsRaw === "number"
              ? tsRaw
              : Date.now();
        out.push({
          kind: "inbound_message",
          providerEventId: messageId || `in:${sha256Hex(JSON.stringify(m)).slice(0, 24)}`,
          phoneNumberId,
          waUserId: String(m.from ?? ""),
          messageId: messageId || `in:${sha256Hex(JSON.stringify(m)).slice(0, 24)}`,
          text,
          timestamp,
        });
      }

      const statuses = Array.isArray(value.statuses) ? value.statuses : [];
      for (const st of statuses) {
        if (!st || typeof st !== "object") continue;
        const s = st as Record<string, unknown>;
        const statusRaw = String(s.status ?? "");
        const status =
          statusRaw === "sent" ||
          statusRaw === "delivered" ||
          statusRaw === "read" ||
          statusRaw === "failed"
            ? statusRaw
            : null;
        if (!status) {
          out.push({
            kind: "unsupported",
            providerEventId: `st:${sha256Hex(JSON.stringify(s)).slice(0, 16)}`,
            reason: `unsupported_status:${statusRaw}`,
          });
          continue;
        }
        const messageId = String(s.id ?? "");
        const tsRaw = s.timestamp;
        const timestamp =
          typeof tsRaw === "string"
            ? Number(tsRaw) * (String(tsRaw).length <= 10 ? 1000 : 1)
            : typeof tsRaw === "number"
              ? tsRaw
              : Date.now();
        out.push({
          kind: "status",
          providerEventId: messageId || `st:${sha256Hex(JSON.stringify(s)).slice(0, 24)}`,
          phoneNumberId,
          messageId,
          status,
          timestamp,
        });
      }

      if (messages.length === 0 && statuses.length === 0) {
        out.push({
          kind: "unsupported",
          providerEventId: `chg:${sha256Hex(JSON.stringify(value)).slice(0, 16)}`,
          reason: `unsupported_field:${String(c.field ?? "unknown")}`,
        });
      }
    }
  }

  return out;
}

export const MAX_WEBHOOK_RETRIES = 3;
