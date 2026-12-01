import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { isFeatureEnabled } from "../feature-flags";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace, type DashboardWorkspace } from "../workspace";

export async function requireStudioAccess(pathname: string): Promise<{
  workspace: DashboardWorkspace;
  supabase: Awaited<ReturnType<typeof createDashboardSupabase>>;
}> {
  const workspace = await requireDashboardWorkspace(pathname);

  if (!isFeatureEnabled("aiStudioLive")) {
    redirect("/app/creator/studio?error=studio_gated");
  }

  if (workspace.active.organization.orgType !== "creator") {
    redirect("/app/forbidden");
  }

  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });

  if (!can(principal, "studio:read")) {
    redirect("/app/forbidden");
  }

  if (!dashboardSupabaseReady()) {
    redirect(`${pathname}?error=supabase_unconfigured`);
  }

  const supabase = await createDashboardSupabase();
  return { workspace, supabase };
}

export async function requireStudioGenerate(pathname: string) {
  const ctx = await requireStudioAccess(pathname);
  const principal = buildPrincipal({
    orgRole: ctx.workspace.active.role,
    selfServeRole: ctx.workspace.active.organization.orgType,
    emailVerified: ctx.workspace.emailVerified,
  });
  if (!can(principal, "studio:generate")) {
    redirect("/app/forbidden");
  }
  return ctx;
}
