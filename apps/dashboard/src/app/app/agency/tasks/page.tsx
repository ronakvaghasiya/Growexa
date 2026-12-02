import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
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
      <GatedPanel title="Tasks gated" description="Client-scoped tasks require agencyClientsLive." />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Tasks</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Client-scoped assignments with valid transitions, overdue tracking, and activity history.
        </p>
      </div>
      <EmptyState
        title={dashboardSupabaseReady() ? "No tasks yet" : "Tasks unavailable"}
        description={
          dashboardSupabaseReady()
            ? "Assignees must be authorized on the client. Nothing is invented here."
            : "Unavailable without a configured database."
        }
      />
    </div>
  );
}
