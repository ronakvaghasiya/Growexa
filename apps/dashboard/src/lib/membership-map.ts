import { isOrgMemberRole, isSelfServeRole } from "@growexa/auth";
import type { WorkspaceMembership } from "./workspace";

type OrgEmbed = {
  id: string;
  name: string;
  slug: string;
  org_type: string;
};

export type MembershipQueryRow = {
  organization_id: string;
  role: string;
  status: string;
  organizations: OrgEmbed | OrgEmbed[] | null;
};

function unwrapOrg(value: MembershipQueryRow["organizations"]): OrgEmbed | null {
  if (!value) return null;
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

export function mapMembershipRow(row: MembershipQueryRow): WorkspaceMembership | null {
  const org = unwrapOrg(row.organizations);
  if (!org) return null;
  if (!isSelfServeRole(org.org_type)) return null;
  if (!isOrgMemberRole(row.role)) return null;
  if (row.status !== "active") return null;
  return {
    organizationId: row.organization_id,
    role: row.role,
    status: row.status,
    organization: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      orgType: org.org_type,
    },
  };
}

export function mapMembershipRows(rows: unknown): WorkspaceMembership[] {
  if (!Array.isArray(rows)) return [];
  return (rows as MembershipQueryRow[])
    .map(mapMembershipRow)
    .filter((m): m is WorkspaceMembership => Boolean(m));
}
