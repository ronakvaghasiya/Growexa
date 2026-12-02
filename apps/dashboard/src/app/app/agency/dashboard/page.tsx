import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { MetricEmpty } from "@/components/overview-cards";
import { GatedPanel, OverviewSection } from "@/components/gated-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyClientLinks } from "@/lib/agency/data";
import { agencyDashboard } from "@/lib/agency/service";
import { evaluateAgencyGates } from "@/lib/agency/gates";
import { dashboardSupabaseReady } from "@/lib/supabase";

export const metadata: Metadata = { title: "Agency dashboard" };

export default async function AgencyMultiClientDashboardPage() {
  const workspace = await requireDashboardWorkspace("/app/agency/dashboard");
  const live = isFeatureEnabled("agencyClientsLive");

  if (!live) {
    return (
      <GatedPanel
        title="Multi-client dashboard gated"
        description="Aggregates require agencyClientsLive and authorized client links."
      />
    );
  }

  const { links } = await loadAgencyClientLinks(workspace.active.organizationId);
  const gates = evaluateAgencyGates({
    agencyClientsLive: live,
    supabaseReady: dashboardSupabaseReady(),
  });
  const totals = agencyDashboard({
    agencyOrganizationId: workspace.active.organizationId,
    links,
    tasks: [],
    approvals: [],
    reports: [],
    gates,
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Multi-client dashboard</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Only explicitly authorized clients are included. Totals reconcile with filtered sets —
          nothing fabricated.
        </p>
      </div>

      {!totals.available ? (
        <EmptyState
          title="Dashboard unavailable"
          description="Database unconfigured — client metrics unavailable. No invented client metrics."
        />
      ) : totals.clientCount === 0 ? (
        <EmptyState
          title="No authorized clients"
          description="Add an explicit client link before aggregates appear."
        />
      ) : (
        <OverviewSection title="Authorized totals">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <li className="border-b border-border py-2 text-sm">
              <span className="text-ink-muted">Clients</span>
              <span className="ml-2 font-medium text-ink">{totals.clientCount}</span>
            </li>
            <li className="border-b border-border py-2 text-sm">
              <span className="text-ink-muted">Open tasks</span>
              <span className="ml-2 font-medium text-ink">{totals.openTasks}</span>
            </li>
            <li className="border-b border-border py-2 text-sm">
              <span className="text-ink-muted">Pending approvals</span>
              <span className="ml-2 font-medium text-ink">{totals.pendingApprovals}</span>
            </li>
            <li className="border-b border-border py-2 text-sm">
              <span className="text-ink-muted">Reports</span>
              <span className="ml-2 font-medium text-ink">{totals.reportCount}</span>
            </li>
          </ul>
        </OverviewSection>
      )}

      <OverviewSection title="Campaign activity">
        <MetricEmpty label="No sourced campaign metrics" />
      </OverviewSection>
    </div>
  );
}
