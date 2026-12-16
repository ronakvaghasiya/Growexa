import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { getCampaignGates } from "@/lib/campaigns";
import { fetchOrgCampaignDeliverables } from "@/lib/campaigns/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign deliverables" };

export default async function BrandCampaignDeliverablesPage() {
  const workspace = await requireDashboardWorkspace("/app/brand/campaigns/deliverables");
  const gates = getCampaignGates();
  const items = await fetchOrgCampaignDeliverables({
    organizationId: workspace.active.organizationId,
  });

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Deliverables</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Assigned work, deadlines, versioned submissions, and approval / revision requests.
        </p>
      </div>
      {!gates.deliverablesAllowed ? (
        <GatedPanel
          title="Deliverables gated"
          description="Enable localCatalogWrites or GROWEXA_CAMPAIGN_DELIVERABLES_LIVE with campaignsLive."
          badge="Not live — pending provider approval"
        />
      ) : null}
      {items.length === 0 ? (
        <EmptyState
          title="No deliverables"
          description="Honest empty — overdue state computed only from real due dates."
          action={
            <Badge variant="warning">{gates.deliverablesAllowed ? "Empty" : "Gated"}</Badge>
          }
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((d) => (
            <li key={d.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
              <div>
                <div className="font-medium">{d.title}</div>
                <div className="text-sm text-ink-muted">
                  {d.campaignName ?? d.campaignId} · {d.status}
                  {d.dueAt ? ` · due ${new Date(d.dueAt).toLocaleString()}` : ""}
                </div>
              </div>
              <Badge variant={d.overdue ? "danger" : "muted"}>
                {d.overdue ? "Overdue" : d.status}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
