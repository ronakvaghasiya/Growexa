/**
 * Pure tenant-isolation helpers mirroring RLS membership checks.
 * Used by unit/integration tests when a live PostgREST instance is unavailable.
 */

export type MembershipRow = {
  organizationId: string;
  userId: string;
  status: "active" | "invited" | "revoked";
};

export type TenantRow = {
  id: string;
  organizationId: string;
};

export function canAccessTenantRow(
  actorUserId: string | null,
  row: TenantRow,
  memberships: MembershipRow[],
  opts?: { platformAdmin?: boolean },
): boolean {
  if (!actorUserId) return false;
  if (opts?.platformAdmin) return true;
  return memberships.some(
    (m) =>
      m.userId === actorUserId &&
      m.organizationId === row.organizationId &&
      m.status === "active",
  );
}

export function filterTenantRows<T extends TenantRow>(
  actorUserId: string | null,
  rows: T[],
  memberships: MembershipRow[],
  opts?: { platformAdmin?: boolean },
): T[] {
  return rows.filter((row) => canAccessTenantRow(actorUserId, row, memberships, opts));
}
