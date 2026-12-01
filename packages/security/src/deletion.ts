import { randomBytes } from "node:crypto";
import { sha256Hex } from "./crypto";

export type DeletionStatus =
  | "requested"
  | "queued"
  | "in_progress"
  | "completed"
  | "rejected"
  | "held";

export type AccountDeletionRequest = {
  id: string;
  organizationId: string;
  subjectUserId: string;
  requestedByUserId: string;
  status: DeletionStatus;
  requestHash: string;
  legalHold: boolean;
  retentionException: string | null;
  providerRevocations: string[];
  createdAt: number;
  completedAt: number | null;
};

export type DeletionMutation =
  | { ok: true; request: AccountDeletionRequest }
  | { ok: false; errorCode: string; error: string };

function newId(): string {
  return randomBytes(16).toString("hex");
}

/**
 * Authenticated deletion request — tenant-scoped, fail-closed on missing ids.
 */
export function createDeletionRequest(input: {
  organizationId: string;
  subjectUserId: string;
  requestedByUserId: string;
  /** Optional idempotency material (e.g. signed_request body). */
  rawEvidence?: string;
  legalHold?: boolean;
  now?: number;
}): DeletionMutation {
  if (!input.organizationId || !input.subjectUserId || !input.requestedByUserId) {
    return { ok: false, errorCode: "invalid_scope", error: "tenant and user ids required" };
  }
  // Only org members / self / platform admin should call; caller enforces auth.
  const now = input.now ?? Date.now();
  const evidence = input.rawEvidence ?? `${input.organizationId}:${input.subjectUserId}:${now}`;
  return {
    ok: true,
    request: {
      id: newId(),
      organizationId: input.organizationId,
      subjectUserId: input.subjectUserId,
      requestedByUserId: input.requestedByUserId,
      status: input.legalHold ? "held" : "requested",
      requestHash: sha256Hex(evidence),
      legalHold: Boolean(input.legalHold),
      retentionException: input.legalHold ? "legal_hold" : null,
      providerRevocations: [],
      createdAt: now,
      completedAt: null,
    },
  };
}

/** Idempotent: same requestHash returns existing row unchanged. */
export function applyDeletionRequest(
  existing: AccountDeletionRequest | null,
  next: AccountDeletionRequest,
): AccountDeletionRequest {
  if (existing && existing.requestHash === next.requestHash) {
    return existing;
  }
  if (existing && existing.organizationId !== next.organizationId) {
    // Cross-tenant collision — refuse to overwrite
    return existing;
  }
  return next;
}

export function attachProviderRevocation(
  request: AccountDeletionRequest,
  provider: string,
): AccountDeletionRequest {
  if (request.legalHold || request.status === "held") return request;
  const name = provider.trim().toLowerCase();
  if (!name || request.providerRevocations.includes(name)) return request;
  return {
    ...request,
    providerRevocations: [...request.providerRevocations, name],
    status: request.status === "requested" ? "in_progress" : request.status,
  };
}

export function completeDeletionRequest(
  request: AccountDeletionRequest,
  opts?: { retentionException?: string | null; now?: number },
): DeletionMutation {
  if (request.legalHold || request.status === "held") {
    return {
      ok: false,
      errorCode: "legal_hold",
      error: "Deletion blocked by legal hold",
    };
  }
  if (request.status === "completed") {
    return { ok: true, request }; // idempotent
  }
  return {
    ok: true,
    request: {
      ...request,
      status: "completed",
      retentionException: opts?.retentionException ?? request.retentionException,
      completedAt: opts?.now ?? Date.now(),
    },
  };
}

/** Tenant guard for reads/mutations. */
export function assertSameTenant(
  request: AccountDeletionRequest,
  organizationId: string,
): boolean {
  return request.organizationId === organizationId;
}
