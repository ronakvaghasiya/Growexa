import { createHmac, timingSafeEqual } from "node:crypto";
import { sha256Hex } from "./crypto";

export { sha256Hex };

function b64UrlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  return Buffer.from(padded + pad, "base64");
}

function b64UrlEncode(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function signMetaPayload(payload: Record<string, unknown>, appSecret: string): string {
  const encoded = b64UrlEncode(Buffer.from(JSON.stringify(payload), "utf8"));
  const sig = createHmac("sha256", appSecret).update(encoded).digest();
  return `${b64UrlEncode(sig)}.${encoded}`;
}

export type VerifySignedRequestResult =
  | { ok: true; payload: Record<string, unknown> }
  | { ok: false; errorCode: string; error: string };

export function verifyMetaSignedRequest(
  signedRequest: string,
  appSecret: string,
): VerifySignedRequestResult {
  const parts = signedRequest.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, errorCode: "malformed_signed_request", error: "Expected sig.payload" };
  }
  const [encodedSig, encodedPayload] = parts;
  let expected: Buffer;
  let provided: Buffer;
  try {
    expected = createHmac("sha256", appSecret).update(encodedPayload).digest();
    provided = b64UrlDecode(encodedSig);
  } catch {
    return { ok: false, errorCode: "decode_failed", error: "Unable to decode signed_request" };
  }
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return { ok: false, errorCode: "invalid_signature", error: "signed_request signature mismatch" };
  }
  try {
    const json = JSON.parse(b64UrlDecode(encodedPayload).toString("utf8")) as Record<string, unknown>;
    return { ok: true, payload: json };
  } catch {
    return { ok: false, errorCode: "invalid_payload", error: "Payload is not JSON" };
  }
}
