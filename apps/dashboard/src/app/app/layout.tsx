import { AdoptionHost } from "@/components/adoption/adoption-host";
import { DashboardShell } from "@/components/dashboard-shell";
import { loadAdoptionBundle } from "@/lib/adoption/data";
import { listNotifications } from "@/lib/notifications";
import { loadDashboardWorkspace } from "@/lib/workspace";
import { shouldShowWelcome } from "@growexa/adoption";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const workspace = await loadDashboardWorkspace();
  const [{ unreadCount }, adoption] = await Promise.all([
    listNotifications({
      userId: workspace.userId,
      organizationId: workspace.active.organizationId,
    }),
    loadAdoptionBundle(workspace),
  ]);

  const progress = adoption.progress;
  const showWelcome = progress ? shouldShowWelcome(progress) : true;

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
      <AdoptionHost
        displayName={workspace.displayName}
        workspaceName={workspace.active.organization.name}
        orgType={workspace.active.organization.orgType}
        showWelcome={showWelcome}
        items={adoption.items}
        summary={adoption.summary}
        checklistDismissed={Boolean(progress?.checklistDismissedAt)}
        tourSteps={adoption.tourSteps}
        tourStatus={progress?.tourStatus ?? "not_started"}
        tourStepIndex={progress?.tourStepIndex ?? 0}
        tourLabel={adoption.tourLabel}
      />
      {children}
    </DashboardShell>
  );
}
