import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign reports" };

export default async function BrandCampaignReportsPage() {
  await requireDashboardWorkspace("/app/brand/campaigns/reports");
  const live = isFeatureEnabled("campaignsLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Completion reports</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Approved deliverables, budget/fees (INR minor units), and labeled metrics. Unverified
          metrics stay null — never fabricated reach or GMV.
        </p>
      </div>
      {!live ? (
        <GatedPanel
          title="Reports gated"
          description="Export requires owner/admin + completed/active campaign when live."
          badge="Not live — pending provider approval"
        />
      ) : null}
      <EmptyState
        title="No completion reports"
        description="Honest empty — null metrics ≠ zero."
        action={<Badge variant="warning">{live ? "Empty" : "Gated"}</Badge>}
      />
    </Stack>
  );
}
