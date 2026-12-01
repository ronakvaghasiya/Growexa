import { hmacSha256Hex, safeEqualHex, sha256Hex } from "./crypto";

export type SignatureVerifyInput = {
  secret: string;
  rawBody: string | Buffer;
  signatureHeader: string | null;
  /** Prefix before hex, e.g. `sha256=` (Meta / Growexa ingest). */
  prefix?: string;
};

/** HMAC-SHA256 raw-body signature with constant-time compare. */
export function verifyHmacSha256Signature(input: SignatureVerifyInput): boolean {
  if (!input.signatureHeader || !input.secret) return false;
  const prefix = input.prefix ?? "sha256=";
  let provided = input.signatureHeader.trim();
  if (prefix && provided.toLowerCase().startsWith(prefix.toLowerCase())) {
    provided = provided.slice(prefix.length).trim();
  }
  provided = provided.toLowerCase();
  const expected = hmacSha256Hex(input.secret, input.rawBody).toLowerCase();
  return safeEqualHex(provided, expected);
}

/** Meta `X-Hub-Signature-256: sha256=<hex>` */
export function verifyMetaSignature(input: {
  appSecret: string;
  rawBody: string | Buffer;
  signatureHeader: string | null;
}): boolean {
  return verifyHmacSha256Signature({
    secret: input.appSecret,
    rawBody: input.rawBody,
    signatureHeader: input.signatureHeader,
    prefix: "sha256=",
  });
}

export type WebhookIngestDecision =
  | { ok: true; status: "accepted" | "duplicate"; providerEventId: string; requestHash: string }
  | { ok: false; errorCode: string; status: number };

/**
 * Central ingest gate: signature → event id → replay/dedupe.
 * Caller supplies alreadySeen from durable store (tenant-scoped).
 */
export function decideWebhookIngest(input: {
  rawBody: string;
  signatureHeader: string | null;
  appSecret: string | undefined;
  providerEventId: string | null;
  alreadySeen: boolean;
  unconfiguredStatus?: number;
}): WebhookIngestDecision {
  if (!input.appSecret) {
    return { ok: false, errorCode: "meta_unconfigured", status: input.unconfiguredStatus ?? 503 };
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

/** In-memory replay window for tests / single-node sandbox. */
const seenEvents = new Map<string, number>();

export function markWebhookSeen(key: string, ttlMs = 24 * 60 * 60 * 1000, now = Date.now()) {
  seenEvents.set(key, now + ttlMs);
}

export function wasWebhookSeen(key: string, now = Date.now()): boolean {
  const exp = seenEvents.get(key);
  if (!exp) return false;
  if (exp <= now) {
    seenEvents.delete(key);
    return false;
  }
  return true;
}

export function resetWebhookSeenStore() {
  seenEvents.clear();
}
