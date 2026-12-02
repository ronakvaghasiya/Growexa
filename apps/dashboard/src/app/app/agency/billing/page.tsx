import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { defaultQuotaSnapshot } from "@/lib/agency/quotas";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency usage" };

export default async function AgencyBillingLimitsPage() {
  const workspace = await requireDashboardWorkspace("/app/agency/billing");
  const live = isFeatureEnabled("agencyClientsLive");

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Usage & limits"
          description="Plan-specific client and seat limits for this agency."
        />
        <GatedPanel
          title="Usage limits unavailable"
          description="Client and seat quotas stay unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  const draft = defaultQuotaSnapshot(workspace.active.organizationId, "starter");
  const billingLive = isFeatureEnabled("billingLive");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usage & limits"
        description="Plan-specific client and seat limits. Atomic quota checks; live charges stay unavailable until a payments provider and price approval are in place."
      />

      <SectionPanel title="Quota snapshot">
        <dl className="divide-y divide-border text-sm">
          <div className="flex justify-between gap-4 py-2.5 first:pt-0">
            <dt className="text-ink-muted">Draft plan</dt>
            <dd className="font-mono text-ink">{draft.planCode ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-muted">Clients</dt>
            <dd className="text-ink">
              {dashboardSupabaseReady() ? `${draft.clientsUsed}/${draft.clientsLimit}` : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-muted">Seats</dt>
            <dd className="text-ink">
              {dashboardSupabaseReady() ? `${draft.seatsUsed}/${draft.seatsLimit}` : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5 last:pb-0">
            <dt className="text-ink-muted">Live billing</dt>
            <dd className="text-ink">{billingLive ? "Enabled" : "Unavailable"}</dd>
          </div>
        </dl>
      </SectionPanel>

      {!dashboardSupabaseReady() ? (
        <EmptyState
          title="Quota snapshot unavailable"
          description="Draft limits shown for planning only. Live usage requires billing entitlements."
        />
      ) : null}
    </div>
  );
}
