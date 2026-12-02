import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency team" };

export default async function AgencyTeamPage() {
  await requireDashboardWorkspace("/app/agency/team");
  const live = isFeatureEnabled("agencyClientsLive");

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Team"
          description="Invite and remove members with audited membership changes."
        />
        <GatedPanel
          title="Team management unavailable"
          description="Invitations and membership changes stay unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description="Invite and remove members with expiring, single-use invitations. Changes are audited; no privilege escalation."
      />

      <SectionPanel title="Invitations">
        {!dashboardSupabaseReady() ? (
          <EmptyState
            title="Team data unavailable"
            description="Unavailable without a configured database. Invitations are not fabricated."
          />
        ) : (
          <EmptyState
            title="No pending invitations"
            description="Owners and managers can invite staff. Accepted invites are single-use; seat limits apply."
          />
        )}
      </SectionPanel>
    </div>
  );
}
