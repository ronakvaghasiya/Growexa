import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency tasks" };

export default async function AgencyTasksPage() {
  await requireDashboardWorkspace("/app/agency/tasks");
  const live = isFeatureEnabled("agencyClientsLive");

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader title="Tasks" description="Client-scoped assignments for agency delivery." />
        <GatedPanel
          title="Tasks unavailable"
          description="Client-scoped tasks stay unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description="Client-scoped assignments with valid transitions, overdue tracking, and activity history."
      />
      <SectionPanel title="Assignments">
        <EmptyState
          title={dashboardSupabaseReady() ? "No tasks yet" : "Tasks unavailable"}
          description={
            dashboardSupabaseReady()
              ? "Assignees must be authorized on the client. Nothing is invented here."
              : "Unavailable without a configured database."
          }
        />
      </SectionPanel>
    </div>
  );
}
