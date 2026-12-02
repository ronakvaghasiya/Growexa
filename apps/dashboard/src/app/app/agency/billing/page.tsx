import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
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
      <GatedPanel
        title="Usage limits gated"
        description="Client and seat quotas require agencyClientsLive."
      />
    );
  }

  const draft = defaultQuotaSnapshot(workspace.active.organizationId, "starter");
  const billingLive = isFeatureEnabled("billingLive");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Usage & limits</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Plan-specific client and seat limits. Atomic quota checks; live charges stay unavailable until provider approval
          until billingLive + Razorpay.
        </p>
      </div>

      <dl className="divide-y divide-border border-y border-border text-sm">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Draft plan</dt>
          <dd className="font-mono text-ink">{draft.planCode ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Clients</dt>
          <dd className="text-ink">
            {dashboardSupabaseReady() ? `${draft.clientsUsed}/${draft.clientsLimit}` : "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Seats</dt>
          <dd className="text-ink">
            {dashboardSupabaseReady() ? `${draft.seatsUsed}/${draft.seatsLimit}` : "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Billing live</dt>
          <dd className="text-ink">{billingLive ? "On" : "Off"}</dd>
        </div>
      </dl>

      {!dashboardSupabaseReady() ? (
        <EmptyState
          title="Quota snapshot unavailable"
          description="Draft limits shown for planning only. Live usage requires billing entitlements."
        />
      ) : null}
    </div>
  );
}
