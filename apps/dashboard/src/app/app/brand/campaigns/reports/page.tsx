import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { getCampaignGates } from "@/lib/campaigns";
import { fetchOrgCampaignReports } from "@/lib/campaigns/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign reports" };

export default async function BrandCampaignReportsPage() {
  const workspace = await requireDashboardWorkspace("/app/brand/campaigns/reports");
  const gates = getCampaignGates();
  const reports = await fetchOrgCampaignReports({
    organizationId: workspace.active.organizationId,
  });

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Completion reports</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Approved deliverables, budget/fees (INR minor units), and labeled metrics. Unverified
          metrics stay null — never fabricated reach or GMV.
        </p>
      </div>
      {!gates.campaignsLiveFlag ? (
        <GatedPanel
          title="Commercial reports not live"
          description="Local/tenant rows still list when present. Export and commercial claims stay gated until campaignsLive."
          badge="Not live — pending provider approval"
        />
      ) : null}
      {reports.length === 0 ? (
        <EmptyState
          title="No completion reports"
          description="Honest empty — null metrics ≠ zero."
          action={
            <Badge variant="warning">
              {gates.listReadAllowed || gates.managementAllowed ? "Empty" : "Gated"}
            </Badge>
          }
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {reports.map((r) => (
            <li key={r.id} className="grid gap-1 py-3 text-sm">
              <div className="font-medium">{r.campaignName ?? r.campaignId}</div>
              <div className="text-ink-muted">
                Approved deliverables: {r.approvedDeliverables}
                {r.budgetSpentMinor != null
                  ? ` · spent ₹${(r.budgetSpentMinor / 100).toFixed(0)}`
                  : " · spent n/a"}
                {r.feesMinor != null ? ` · fees ₹${(r.feesMinor / 100).toFixed(0)}` : ""}
              </div>
              <div className="text-ink-muted">
                Reach: {r.reach == null ? "null" : r.reach} · Engagements:{" "}
                {r.engagements == null ? "null" : r.engagements} · source {r.metricSource}
              </div>
              {r.notes ? <p>{r.notes}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
