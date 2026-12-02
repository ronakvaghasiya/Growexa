export type VerificationDraftInput = {
  profileId: string;
  evidenceStoragePath: string;
};

export type VerificationValidationResult =
  | {
      ok: true;
      value: { profileId: string; evidenceStoragePath: string };
    }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Private storage path only — never a public URL with evidence payload. */
const PRIVATE_PATH_RE = /^org\/[0-9a-f-]{36}\/verification\/[a-zA-Z0-9._-]{8,200}$/;

export function validateVerificationDraft(
  input: VerificationDraftInput,
): VerificationValidationResult {
  if (!UUID_RE.test(input.profileId)) return { ok: false, error: "invalid_profile" };
  if (
    typeof input.evidenceStoragePath !== "string" ||
    !PRIVATE_PATH_RE.test(input.evidenceStoragePath)
  ) {
    return { ok: false, error: "invalid_evidence_path" };
  }
  return {
    ok: true,
    value: {
      profileId: input.profileId,
      evidenceStoragePath: input.evidenceStoragePath,
    },
  };
}

export function validateRejectionReason(reason: string | null | undefined): {
  ok: true;
  reason: string;
} | { ok: false; error: string } {
  if (typeof reason !== "string") return { ok: false, error: "invalid_rejection_reason" };
  const t = reason.trim();
  if (t.length < 1 || t.length > 1000) return { ok: false, error: "invalid_rejection_reason" };
  return { ok: true, reason: t };
}

/** Never show a verified badge without approved verification status. */
export function verificationBadge(status: string | null | undefined): "none" | "verified" {
  return status === "approved" ? "verified" : "none";
}
