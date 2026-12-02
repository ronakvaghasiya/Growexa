import type { AgencyQuotaSnapshot } from "./types";

export type QuotaCheckResult =
  | { allowed: true; snapshot: AgencyQuotaSnapshot }
  | { allowed: false; error: "client_limit" | "seat_limit"; snapshot: AgencyQuotaSnapshot };

/** Atomic-style quota check — compare-and-increment semantics for unit tests. */
export function checkClientQuota(
  snapshot: AgencyQuotaSnapshot,
): QuotaCheckResult {
  if (snapshot.clientsUsed >= snapshot.clientsLimit) {
    return { allowed: false, error: "client_limit", snapshot };
  }
  return { allowed: true, snapshot };
}

export function checkSeatQuota(snapshot: AgencyQuotaSnapshot): QuotaCheckResult {
  if (snapshot.seatsUsed >= snapshot.seatsLimit) {
    return { allowed: false, error: "seat_limit", snapshot };
  }
  return { allowed: true, snapshot };
}

export function reserveClientSlot(
  snapshot: AgencyQuotaSnapshot,
): QuotaCheckResult {
  const check = checkClientQuota(snapshot);
  if (!check.allowed) return check;
  return {
    allowed: true,
    snapshot: { ...snapshot, clientsUsed: snapshot.clientsUsed + 1 },
  };
}

export function releaseClientSlot(snapshot: AgencyQuotaSnapshot): AgencyQuotaSnapshot {
  return {
    ...snapshot,
    clientsUsed: Math.max(0, snapshot.clientsUsed - 1),
  };
}

export function reserveSeatSlot(snapshot: AgencyQuotaSnapshot): QuotaCheckResult {
  const check = checkSeatQuota(snapshot);
  if (!check.allowed) return check;
  return {
    allowed: true,
    snapshot: { ...snapshot, seatsUsed: snapshot.seatsUsed + 1 },
  };
}

export function releaseSeatSlot(snapshot: AgencyQuotaSnapshot): AgencyQuotaSnapshot {
  return {
    ...snapshot,
    seatsUsed: Math.max(0, snapshot.seatsUsed - 1),
  };
}

/** After revocation — access denied regardless of residual quota. */
export function accessAllowedAfterRevocation(revokedAt: string | null): boolean {
  return revokedAt == null;
}

export function defaultQuotaSnapshot(
  agencyOrganizationId: string,
  planCode: string | null = "starter",
): AgencyQuotaSnapshot {
  const limits =
    planCode === "growth"
      ? { clientsLimit: 25, seatsLimit: 10 }
      : { clientsLimit: 3, seatsLimit: 3 };
  return {
    agencyOrganizationId,
    clientsUsed: 0,
    seatsUsed: 0,
    ...limits,
    planCode,
  };
}
