import { redirect } from "next/navigation";
import {
  canAdmin,
  hasAdminMfaAssurance,
  isPlatformAdminRole,
  type AdminPermission,
  type PlatformAdminRole,
} from "@growexa/auth";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";
import { filterAdminNav, type VisibleAdminNavItem } from "./nav";

export type AdminSession = {
  userId: string;
  email: string | null;
  adminRole: PlatformAdminRole;
  mfaAal: "aal1" | "aal2";
  nav: VisibleAdminNavItem[];
};

export async function requireAdminSession(
  permission: AdminPermission = "admin:access",
): Promise<AdminSession> {
  if (!adminSupabaseReady()) {
    redirect("/login?error=supabase_unconfigured&next=%2Fadmin");
  }

  const supabase = await createAdminSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fadmin");

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const mfaAal = hasAdminMfaAssurance(aalData?.currentLevel ?? null) ? "aal2" : "aal1";
  if (mfaAal !== "aal2") {
    redirect("/mfa?next=%2Fadmin");
  }

  const { data: adminRow } = await supabase
    .from("platform_admins")
    .select("user_id, admin_role, revoked_at")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .maybeSingle();

  if (!adminRow?.user_id) {
    redirect("/login?error=not_platform_admin");
  }

  const rawRole = typeof adminRow.admin_role === "string" ? adminRow.admin_role : "super_admin";
  const adminRole: PlatformAdminRole = isPlatformAdminRole(rawRole) ? rawRole : "super_admin";

  if (!canAdmin(adminRole, permission, mfaAal)) {
    redirect("/admin/forbidden");
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    adminRole,
    mfaAal,
    nav: filterAdminNav(adminRole),
  };
}
