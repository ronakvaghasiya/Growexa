/** Client-safe MFA enroll payload. Never log or persist these values. */
export type MfaEnrollState =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | {
      kind: "enrolled";
      factorId: string;
      qrCode: string;
      secret: string;
    };

export const MFA_ENROLL_IDLE: MfaEnrollState = { kind: "idle" };

/**
 * Map Supabase enroll response → UI state.
 * Does not log; callers must not console.log / persist the result.
 */
export function toClientEnrollState(data: {
  id: string;
  totp?: { qr_code?: string | null; secret?: string | null } | null;
}): MfaEnrollState {
  const qrCode = data.totp?.qr_code?.trim() ?? "";
  const secret = data.totp?.secret?.trim() ?? "";
  if (!data.id || !qrCode || !secret) {
    return {
      kind: "error",
      message: "Enrollment did not return a QR code and secret. Cancel and try again.",
    };
  }
  return {
    kind: "enrolled",
    factorId: data.id,
    qrCode,
    secret,
  };
}

/** Strip secrets from error text before surfacing in UI / redirects. */
export function sanitizeMfaErrorMessage(raw: string | null | undefined): string {
  const message = (raw ?? "").trim();
  if (!message) return "MFA step failed. Try again.";
  // Defensive: never echo long base32-looking blobs from provider errors.
  if (/[A-Z2-7]{16,}/i.test(message) || /otpauth:\/\//i.test(message) || /secret/i.test(message)) {
    return "MFA step failed. Try again.";
  }
  if (message.length > 160) return "MFA step failed. Try again.";
  return message;
}
