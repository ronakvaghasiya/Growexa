import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { OrgMemberRole, SelfServeRole } from "@growexa/auth";
import { createDashboardSupabase, dashboardSupabaseReady } from "./supabase";
import { defaultHomePath } from "./feature-flags";
import { mapMembershipRows } from "./membership-map";
import { canAccessPath, filterNavForWorkspace, type VisibleNavItem } from "./nav";

export const WORKSPACE_COOKIE = "gx_workspace";

export type WorkspaceOrg = {
  id: string;
  name: string;
  slug: string;
  orgType: SelfServeRole;
};

export type WorkspaceMembership = {
  organizationId: string;
  role: OrgMemberRole;
  status: string;
  organization: WorkspaceOrg;
};

export type DashboardWorkspace = {
  userId: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  avatarUrl: string | null;
  memberships: WorkspaceMembership[];
  active: WorkspaceMembership;
  nav: VisibleNavItem[];
};

/** Non-redirecting loader for API routes — null when unauthenticated / no membership. */
export async function tryLoadDashboardWorkspace(): Promise<DashboardWorkspace | null> {
  if (!dashboardSupabaseReady()) return null;

  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: membershipRows }] = await Promise.all([
    supabase.from("profiles").select("display_name, avatar_url").eq("id", user.id).maybeSingle(),
    supabase
      .from("organization_memberships")
      .select("organization_id, role, status, organizations(id, name, slug, org_type)")
      .eq("user_id", user.id)
      .eq("status", "active"),
  ]);

  const memberships = mapMembershipRows(membershipRows);
  if (memberships.length === 0) return null;

  const cookieStore = await cookies();
  const requestedId = cookieStore.get(WORKSPACE_COOKIE)?.value;
  const active =
    memberships.find((m) => m.organizationId === requestedId) ?? memberships[0]!;

  const emailVerified = Boolean(user.email_confirmed_at);
  const nav = filterNavForWorkspace({
    orgType: active.organization.orgType,
    orgRole: active.role,
    emailVerified,
  });

  return {
    userId: user.id,
    email: user.email ?? null,
    emailVerified,
    displayName: profile?.display_name ?? null,
    avatarUrl: profile?.avatar_url ?? null,
    memberships,
    active,
    nav,
  };
}

export async function loadDashboardWorkspace(): Promise<DashboardWorkspace> {
  if (!dashboardSupabaseReady()) {
    redirect("/login?error=supabase_unconfigured&next=%2Fapp");
  }

  const workspace = await tryLoadDashboardWorkspace();
  if (!workspace) {
    const supabase = await createDashboardSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login?next=%2Fapp");
    redirect("/onboarding");
  }

  return workspace;
}

export async function requireDashboardWorkspace(pathname: string): Promise<DashboardWorkspace> {
  const workspace = await loadDashboardWorkspace();
  const { active, emailVerified } = workspace;

  if (
    !canAccessPath(pathname, {
      orgType: active.organization.orgType,
      orgRole: active.role,
      emailVerified,
    })
  ) {
    redirect("/app/forbidden");
  }

  if (
    (pathname === "/app" || pathname === "/app/") &&
    (active.organization.orgType === "creator" || active.organization.orgType === "brand")
  ) {
    redirect(defaultHomePath(active.organization.orgType));
  }

  return workspace;
}

export function assertMembership(
  memberships: WorkspaceMembership[],
  organizationId: string,
): WorkspaceMembership | null {
  return memberships.find((m) => m.organizationId === organizationId) ?? null;
}
