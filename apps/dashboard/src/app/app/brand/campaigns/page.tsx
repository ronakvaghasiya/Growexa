import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { EntryLink } from "@/components/overview-cards";
import { fetchOrgCampaigns } from "@/lib/campaigns/repo";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaigns" };

const NOT_LIVE = "Not live — pending provider approval";

export default async function BrandCampaignsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/brand/campaigns");
  const live = isFeatureEnabled("campaignsLive");
  const reads = isFeatureEnabled("campaignsReadsLive");
  const localWrites = isFeatureEnabled("localCatalogWrites");
  const params = await searchParams;
  const created = params.created === "1";
  const listing = await fetchOrgCampaigns({
    organizationId: workspace.active.organizationId,
  });

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Campaigns</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Schema-backed drafts and lists. Publish/settle stay gated until commercial campaignsLive.
          No fabricated GMV or metrics.
        </p>
      </div>

      {created ? (
        <p className="text-sm text-success" role="status">
          Campaign draft saved locally.
        </p>
      ) : null}

      {!live ? (
        <GatedPanel
          title="Campaigns not commercially live"
          description={
            localWrites
              ? "Local draft create is enabled via localCatalogWrites. Invite/settle/provider paths stay gated."
              : "Campaign create, publish, and settle stay off until campaignsLive."
          }
          badge={NOT_LIVE}
        />
      ) : null}

      {listing.items.length > 0 ? (
        <ul className="divide-y divide-border border-y border-border">
          {listing.items.map((c) => (
            <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
              <div>
                <div className="font-medium">{c.name}</div>
                <div className="text-sm text-ink-muted">
                  {c.lifecycleStatus} · step {c.wizardStep}
                  {c.objective ? ` · ${c.objective.slice(0, 80)}` : ""}
                </div>
              </div>
              <Badge variant="warning">{live ? c.lifecycleStatus : NOT_LIVE}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={listing.emptyReason === "gated" ? "Campaigns gated" : "No campaigns"}
          description={
            listing.emptyReason === "gated"
              ? "Campaigns stay unavailable until campaign reads are enabled."
              : "Honest empty — zero campaigns ≠ invented inventory or spend."
          }
          action={<Badge variant="warning">{live ? "Empty" : NOT_LIVE}</Badge>}
        />
      )}

      <div className="divide-y divide-border border-y border-border">
        <EntryLink
          href="/app/brand/campaigns/new"
          title="Create campaign"
          description="Wizard: objective → audience → channels → budget → dates."
          locked={!live && !localWrites}
        />
        <EntryLink
          href="/app/brand/campaigns/applications"
          title="Applications"
          description="Shortlist / accept / reject with audit transitions."
          locked={!reads}
        />
        <EntryLink
          href="/app/brand/campaigns/deliverables"
          title="Deliverables"
          description="Deadlines, submissions, approval workflow."
          locked={!reads}
        />
        <EntryLink
          href="/app/brand/campaigns/timeline"
          title="Timeline"
          description="Milestones and status history with timezone."
          locked={!reads}
        />
        <EntryLink
          href="/app/brand/campaigns/reports"
          title="Completion reports"
          description="Approved deliverables + labeled metrics; null ≠ zero."
          locked={!reads}
        />
      </div>
    </Stack>
  );
}
