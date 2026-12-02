import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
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
      <GatedPanel
        title="Approvals gated"
        description="Client approval workflow requires agencyClientsLive."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Approvals</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Authorized client reviewers only. Decisions are versioned and audited.
        </p>
      </div>
      <EmptyState
        title={dashboardSupabaseReady() ? "No pending approvals" : "Approvals unavailable"}
        description={
          dashboardSupabaseReady()
            ? "Requests appear when linked clients submit assets for review."
            : "Unavailable without a configured database — no fabricated approval queues."
        }
      />
    </div>
  );
}
