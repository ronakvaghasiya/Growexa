import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Client approvals" };

export default async function AgencyApprovalsPage() {
  await requireDashboardWorkspace("/app/agency/approvals");
  const live = isFeatureEnabled("agencyClientsLive");

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Approvals"
          description="Authorized client reviewers only. Decisions are versioned and audited."
        />
        <GatedPanel
          title="Approvals unavailable"
          description="Client approval workflow stays unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approvals"
        description="Authorized client reviewers only. Decisions are versioned and audited."
      />
      <SectionPanel title="Pending">
        <EmptyState
          title={dashboardSupabaseReady() ? "No pending approvals" : "Approvals unavailable"}
          description={
            dashboardSupabaseReady()
              ? "Requests appear when linked clients submit assets for review."
              : "Unavailable without a configured database — no fabricated approval queues."
          }
        />
      </SectionPanel>
    </div>
  );
}
