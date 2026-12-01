import { DashboardShell } from "@/components/dashboard-shell";
import { listNotifications } from "@/lib/notifications";
import { loadDashboardWorkspace } from "@/lib/workspace";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const workspace = await loadDashboardWorkspace();
  const { unreadCount } = await listNotifications({
    userId: workspace.userId,
    organizationId: workspace.active.organizationId,
  });

  return (
    <DashboardShell
      nav={workspace.nav}
      memberships={workspace.memberships}
      activeId={workspace.active.organizationId}
      workspaceName={workspace.active.organization.name}
      displayName={workspace.displayName}
      email={workspace.email}
      unreadCount={unreadCount}
    >
      {children}
    </DashboardShell>
  );
}
