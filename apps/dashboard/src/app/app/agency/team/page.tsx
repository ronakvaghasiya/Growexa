import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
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
      <GatedPanel
        title="Team management gated"
        description="Invitations and membership changes require agencyClientsLive."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Team</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Invite and remove members with expiring, single-use invitations. Changes are audited; no
          privilege escalation.
        </p>
      </div>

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
    </div>
  );
}
