"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createDashboardSupabase, dashboardSupabaseReady } from "./supabase";
import { WORKSPACE_COOKIE, assertMembership } from "./workspace";
import { mapMembershipRows } from "./membership-map";
import { defaultHomePath } from "./feature-flags";

export async function switchWorkspaceAction(formData: FormData) {
  if (!dashboardSupabaseReady()) {
    redirect("/login?error=supabase_unconfigured");
  }

  const organizationId = String(formData.get("organization_id") ?? "").trim();
  if (!organizationId) {
    redirect("/app/forbidden");
  }

  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase
    .from("organization_memberships")
    .select("organization_id, role, status, organizations(id, name, slug, org_type)")
    .eq("user_id", user.id)
    .eq("status", "active");

  const memberships = mapMembershipRows(data);
  const allowed = assertMembership(memberships, organizationId);
  if (!allowed) {
    redirect("/app/forbidden");
  }

  const cookieStore = await cookies();
  cookieStore.set(WORKSPACE_COOKIE, organizationId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });

  revalidatePath("/app", "layout");
  redirect(defaultHomePath(allowed.organization.orgType));
}
