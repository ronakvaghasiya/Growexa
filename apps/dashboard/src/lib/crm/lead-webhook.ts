import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function hmacSha256Hex(secret: string, body: string): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a, "hex");
    const bb = Buffer.from(b, "hex");
    if (ba.length !== bb.length || ba.length === 0) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

export function verifyIngestSignature(input: {
  secret: string;
  body: string;
  signatureHeader: string | null;
}): boolean {
  if (!input.signatureHeader) return false;
  const provided = input.signatureHeader.replace(/^sha256=/i, "").trim().toLowerCase();
  const expected = hmacSha256Hex(input.secret, input.body).toLowerCase();
  return safeEqualHex(provided, expected);
}

export type IngestPayload = {
  full_name?: string;
  email?: string;
  phone?: string;
  source?: string;
  notes?: string;
  external_id?: string;
  consent?: boolean;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

export function validateIngestPayload(
  raw: unknown,
): { ok: true; value: IngestPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "JSON object required" };
  }
  const body = raw as Record<string, unknown>;
  const value: IngestPayload = {};

  if (typeof body.full_name === "string") value.full_name = body.full_name.trim().slice(0, 160);
  if (typeof body.name === "string" && !value.full_name) {
    value.full_name = body.name.trim().slice(0, 160);
  }
  if (typeof body.email === "string") value.email = body.email.trim().toLowerCase().slice(0, 320);
  if (typeof body.phone === "string") value.phone = body.phone.trim().slice(0, 40);
  if (typeof body.source === "string") value.source = body.source.trim().slice(0, 80);
  if (typeof body.notes === "string") value.notes = body.notes.trim().slice(0, 4000);
  if (typeof body.external_id === "string") {
    value.external_id = body.external_id.trim().slice(0, 160);
  }
  if (typeof body.consent === "boolean") value.consent = body.consent;

  if (!value.full_name && !value.email) {
    return { ok: false, error: "full_name or email required" };
  }
  if (value.email && !EMAIL_RE.test(value.email)) {
    return { ok: false, error: "invalid email" };
  }
  return { ok: true, value };
}
