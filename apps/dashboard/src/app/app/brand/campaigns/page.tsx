import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { EntryLink } from "@/components/overview-cards";
import { getCampaignGates, listCampaigns } from "@/lib/campaigns";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaigns" };

export default async function BrandCampaignsPage() {
  await requireDashboardWorkspace("/app/brand/campaigns");
  const live = isFeatureEnabled("campaignsLive");
  const gates = getCampaignGates();
  const listing = listCampaigns({
    organizationId: "00000000-0000-4000-8000-000000000000",
    campaigns: [],
  });

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Campaigns</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Draft wizard, briefs, budgets, invitations, deliverables, and settlements — fail-closed
          until campaignsLive. No fabricated GMV or metrics.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Campaign management gated"
          description="Schema + domain validation ship; live create/publish/settle stay off (MVP-deferred)."
          badge="MVP-deferred"
        />
      ) : null}

      <EmptyState
        title={listing.emptyReason === "gated" ? "Campaigns gated" : "No campaigns"}
        description={
          listing.emptyReason === "gated"
            ? "Enable campaignsLive after approvals to load tenant campaigns."
            : "Honest empty — zero campaigns ≠ invented inventory or spend."
        }
        action={<Badge variant="warning">{live ? "Empty" : "Gated"}</Badge>}
      />

      <div className="divide-y divide-border border-y border-border">
        <EntryLink
          href="/app/brand/campaigns/new"
          title="Create campaign"
          description="Wizard: objective → audience → channels → budget → dates."
          locked={!live}
        />
        <EntryLink
          href="/app/brand/campaigns/applications"
          title="Applications"
          description="Shortlist / accept / reject with audit transitions."
          locked={!live}
        />
        <EntryLink
          href="/app/brand/campaigns/deliverables"
          title="Deliverables"
          description="Deadlines, submissions, approval workflow."
          locked={!live}
        />
        <EntryLink
          href="/app/brand/campaigns/timeline"
          title="Timeline"
          description="Milestones and status history with timezone."
          locked={!live}
        />
        <EntryLink
          href="/app/brand/campaigns/reports"
          title="Completion reports"
          description="Approved deliverables + labeled metrics; null ≠ zero."
          locked={!live}
        />
      </div>

      <ul className="space-y-1 text-sm text-ink-muted">
        {gates.reasons.map((reason) => (
          <li key={reason}>· {reason}</li>
        ))}
      </ul>
    </Stack>
  );
}
