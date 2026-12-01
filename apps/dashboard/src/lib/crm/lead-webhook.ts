import { hmacSha256Hex, sha256Hex } from "@growexa/security/crypto";
import { verifyHmacSha256Signature } from "@growexa/security/webhooks";

export { hmacSha256Hex, sha256Hex };

export function verifyIngestSignature(input: {
  secret: string;
  body: string;
  signatureHeader: string | null;
}): boolean {
  return verifyHmacSha256Signature({
    secret: input.secret,
    rawBody: input.body,
    signatureHeader: input.signatureHeader,
    prefix: "sha256=",
  });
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
