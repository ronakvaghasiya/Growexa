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

/** Meta `X-Hub-Signature-256: sha256=<hex>` */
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
  if (!verifyMetaSignature({
    appSecret: input.appSecret,
    rawBody: input.rawBody,
    signatureHeader: input.signatureHeader,
  })) {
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

export type NormalizedIgEvent =
  | {
      kind: "comment";
      providerEventId: string;
      igUserId: string;
      commentId: string;
      mediaId: string;
      text: string;
      fromId: string;
    }
  | {
      kind: "dm";
      providerEventId: string;
      igUserId: string;
      messageId: string;
      text: string;
      fromId: string;
      timestamp: number;
    }
  | {
      kind: "story_reply";
      providerEventId: string;
      igUserId: string;
      messageId: string;
      text: string;
      fromId: string;
      storyId: string;
      timestamp: number;
    }
  | { kind: "unsupported"; providerEventId: string; reason: string };

/** Best-effort normalize; unsupported shapes are ignored safely. */
export function normalizeWebhookPayload(raw: unknown): NormalizedIgEvent[] {
  if (!raw || typeof raw !== "object") return [];
  const body = raw as Record<string, unknown>;
  const entries = Array.isArray(body.entry) ? body.entry : [];
  const out: NormalizedIgEvent[] = [];

  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    const igUserId = typeof e.id === "string" ? e.id : "unknown";

    const changes = Array.isArray(e.changes) ? e.changes : [];
    for (const change of changes) {
      if (!change || typeof change !== "object") continue;
      const c = change as Record<string, unknown>;
      const value = (c.value && typeof c.value === "object" ? c.value : {}) as Record<string, unknown>;
      if (c.field === "comments") {
        const commentId = String(value.id ?? "");
        const from = value.from && typeof value.from === "object" ? (value.from as Record<string, unknown>) : {};
        const media =
          value.media && typeof value.media === "object"
            ? (value.media as Record<string, unknown>)
            : null;
        out.push({
          kind: "comment",
          providerEventId: commentId || `comment:${sha256Hex(JSON.stringify(value)).slice(0, 24)}`,
          igUserId,
          commentId,
          mediaId: String(media?.id ?? value.media_id ?? ""),
          text: String(value.text ?? ""),
          fromId: String(from.id ?? ""),
        });
      } else {
        out.push({
          kind: "unsupported",
          providerEventId: `change:${String(c.field ?? "unknown")}:${sha256Hex(JSON.stringify(value)).slice(0, 16)}`,
          reason: `unsupported_field:${String(c.field ?? "unknown")}`,
        });
      }
    }

    const messaging = Array.isArray(e.messaging) ? e.messaging : [];
    for (const msg of messaging) {
      if (!msg || typeof msg !== "object") continue;
      const m = msg as Record<string, unknown>;
      const message = m.message && typeof m.message === "object" ? (m.message as Record<string, unknown>) : null;
      const sender = m.sender && typeof m.sender === "object" ? (m.sender as Record<string, unknown>) : {};
      if (!message) {
        out.push({
          kind: "unsupported",
          providerEventId: `msg:${sha256Hex(JSON.stringify(m)).slice(0, 16)}`,
          reason: "no_message",
        });
        continue;
      }
      const mid = String(message.mid ?? message.id ?? sha256Hex(JSON.stringify(message)).slice(0, 24));
      const text = String(message.text ?? "");
      const timestamp = typeof m.timestamp === "number" ? m.timestamp : Date.now();
      const replyTo = message.reply_to && typeof message.reply_to === "object"
        ? (message.reply_to as Record<string, unknown>)
        : null;
      if (replyTo && replyTo.story) {
        const story = replyTo.story as Record<string, unknown>;
        out.push({
          kind: "story_reply",
          providerEventId: mid,
          igUserId,
          messageId: mid,
          text,
          fromId: String(sender.id ?? ""),
          storyId: String(story.id ?? ""),
          timestamp,
        });
      } else {
        out.push({
          kind: "dm",
          providerEventId: mid,
          igUserId,
          messageId: mid,
          text,
          fromId: String(sender.id ?? ""),
          timestamp,
        });
      }
    }
  }

  return out;
}
