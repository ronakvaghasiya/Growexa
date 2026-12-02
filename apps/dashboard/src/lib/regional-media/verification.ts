import { isValidUuid } from "./registration";
import type { RegionalMediaVerificationStatus } from "./types";

export type VerificationDraftInput = {
  pageId: string;
  evidenceStoragePath: string;
};

export type VerificationValidationResult =
  | {
      ok: true;
      value: { pageId: string; evidenceStoragePath: string };
    }
  | { ok: false; error: string };

/** Private storage path only — never a public URL with evidence payload. */
const PRIVATE_PATH_RE = /^org\/[0-9a-f-]{36}\/regional-media-verification\/[a-zA-Z0-9._-]{8,200}$/;

export function validateVerificationDraft(
  input: VerificationDraftInput,
): VerificationValidationResult {
  if (!isValidUuid(input.pageId)) return { ok: false, error: "invalid_page" };
  if (
    typeof input.evidenceStoragePath !== "string" ||
    !PRIVATE_PATH_RE.test(input.evidenceStoragePath)
  ) {
    return { ok: false, error: "invalid_evidence_path" };
  }
  return {
    ok: true,
    value: {
      pageId: input.pageId,
      evidenceStoragePath: input.evidenceStoragePath,
    },
  };
}

export function validateRejectionReason(reason: string | null | undefined):
  | { ok: true; reason: string }
  | { ok: false; error: string } {
  if (typeof reason !== "string") return { ok: false, error: "invalid_rejection_reason" };
  const t = reason.trim();
  if (t.length < 1 || t.length > 1000) return { ok: false, error: "invalid_rejection_reason" };
  return { ok: true, reason: t };
}

/** Verified badge only after admin approval — never invent. */
export function ownershipVerifiedBadge(
  status: RegionalMediaVerificationStatus | string | null | undefined,
): "none" | "verified" {
  return status === "approved" ? "verified" : "none";
}

export function canTransitionVerification(input: {
  from: RegionalMediaVerificationStatus;
  to: RegionalMediaVerificationStatus;
}): boolean {
  const { from, to } = input;
  if (from === "submitted" && (to === "in_review" || to === "approved" || to === "rejected")) {
    return true;
  }
  if (from === "in_review" && (to === "approved" || to === "rejected")) return true;
  if (from === "approved" && to === "revoked") return true;
  return false;
}

/** Reject / revoke require audited reason. */
export function prepareVerificationDecision(input: {
  from: RegionalMediaVerificationStatus;
  to: "approved" | "rejected" | "revoked";
  rejectionReason?: string | null;
}): { ok: true; to: "approved" | "rejected" | "revoked"; rejectionReason: string | null } | { ok: false; error: string } {
  if (!canTransitionVerification({ from: input.from, to: input.to })) {
    return { ok: false, error: "invalid_transition" };
  }
  if (input.to === "rejected" || input.to === "revoked") {
    const reason = validateRejectionReason(input.rejectionReason);
    if (!reason.ok) return reason;
    return { ok: true, to: input.to, rejectionReason: reason.reason };
  }
  return { ok: true, to: "approved", rejectionReason: null };
}
