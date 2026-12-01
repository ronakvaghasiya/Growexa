"use server";

import { redirect } from "next/navigation";
import { createDashboardSupabase, dashboardSupabaseReady } from "./supabase";
import { markNotificationsRead } from "./notifications";
import { loadDashboardWorkspace } from "./workspace";

export async function markAllNotificationsReadAction() {
  if (!dashboardSupabaseReady()) {
    redirect("/app/notifications");
  }
  const supabase = await createDashboardSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const workspace = await loadDashboardWorkspace();
  await markNotificationsRead({
    userId: user.id,
    organizationId: workspace.active.organizationId,
    ids: [],
  });
  redirect("/app/notifications");
}
