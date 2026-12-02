import { isValidUuid } from "./registration";

const HTTPS_RE = /^https:\/\/[^\s]{3,500}$/i;
const PRIVATE_PATH_RE =
  /^org\/[0-9a-f-]{36}\/regional-media-proof\/[a-zA-Z0-9._-]{8,200}$/;

export type ProofDraftInput = {
  bookingId: string;
  pageId: string;
  publicationUrl: string;
  evidenceStoragePath?: string | null;
};

export type ProofValidationResult =
  | {
      ok: true;
      value: {
        bookingId: string;
        pageId: string;
        publicationUrl: string;
        evidenceStoragePath: string | null;
      };
    }
  | { ok: false; error: string };

export function validateProofDraft(input: ProofDraftInput): ProofValidationResult {
  if (!isValidUuid(input.bookingId)) return { ok: false, error: "invalid_booking" };
  if (!isValidUuid(input.pageId)) return { ok: false, error: "invalid_page" };

  if (typeof input.publicationUrl !== "string" || !HTTPS_RE.test(input.publicationUrl.trim())) {
    return { ok: false, error: "invalid_publication_url" };
  }

  let evidenceStoragePath: string | null = null;
  if (
    input.evidenceStoragePath !== undefined &&
    input.evidenceStoragePath !== null &&
    input.evidenceStoragePath !== ""
  ) {
    if (
      typeof input.evidenceStoragePath !== "string" ||
      !PRIVATE_PATH_RE.test(input.evidenceStoragePath)
    ) {
      return { ok: false, error: "invalid_evidence_path" };
    }
    evidenceStoragePath = input.evidenceStoragePath;
  }

  return {
    ok: true,
    value: {
      bookingId: input.bookingId,
      pageId: input.pageId,
      publicationUrl: input.publicationUrl.trim(),
      evidenceStoragePath,
    },
  };
}
