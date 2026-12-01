import { randomBytes } from "node:crypto";
import { sha256Hex, verifyMetaSignedRequest } from "./signed-request";

export type DeletionRequest = {
  confirmationCode: string;
  igUserId: string | null;
  organizationId: string | null;
  status: "received" | "in_progress" | "completed" | "rejected";
  requestHash: string;
  retentionException: string | null;
  createdAt: number;
  completedAt: number | null;
};

export type DeletionParseResult =
  | { ok: true; igUserId: string; userId: string; requestHash: string; confirmationCode: string }
  | { ok: false; errorCode: string; error: string };

/**
 * Meta signed_request payload for data deletion / deauthorize.
 * Validates signature; never logs tokens.
 */
export function parseDeletionSignedRequest(
  signedRequest: string | null,
  appSecret: string | undefined,
): DeletionParseResult {
  if (!appSecret) {
    return { ok: false, errorCode: "meta_unconfigured", error: "App secret missing" };
  }
  if (!signedRequest) {
    return { ok: false, errorCode: "missing_signed_request", error: "signed_request required" };
  }

  const verified = verifyMetaSignedRequest(signedRequest, appSecret);
  if (!verified.ok) {
    return { ok: false, errorCode: verified.errorCode, error: verified.error };
  }

  const igUserId =
    typeof verified.payload.user_id === "string"
      ? verified.payload.user_id
      : typeof verified.payload.ig_user_id === "string"
        ? verified.payload.ig_user_id
        : null;

  if (!igUserId) {
    return { ok: false, errorCode: "missing_user", error: "user_id missing in payload" };
  }

  const confirmationCode = randomBytes(12).toString("hex");
  const requestHash = sha256Hex(signedRequest);

  return {
    ok: true,
    igUserId,
    userId: igUserId,
    requestHash,
    confirmationCode,
  };
}

export function applyDeletion(
  existing: DeletionRequest | null,
  parsed: Extract<DeletionParseResult, { ok: true }>,
  organizationId: string | null,
  now = Date.now(),
): DeletionRequest {
  if (existing && existing.requestHash === parsed.requestHash) {
    return existing; // idempotent
  }
  return {
    confirmationCode: parsed.confirmationCode,
    igUserId: parsed.igUserId,
    organizationId,
    status: "received",
    requestHash: parsed.requestHash,
    retentionException: null,
    createdAt: now,
    completedAt: null,
  };
}

export function completeDeletion(
  request: DeletionRequest,
  opts?: { retentionException?: string | null; now?: number },
): DeletionRequest {
  return {
    ...request,
    status: "completed",
    retentionException: opts?.retentionException ?? null,
    completedAt: opts?.now ?? Date.now(),
  };
}
