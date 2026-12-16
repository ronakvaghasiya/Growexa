import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { OverviewSection } from "@/components/gated-panel";
import { ModuleStatusStrip } from "@/components/module-status";
import { EntryLink } from "@/components/overview-cards";
import { PageHeader } from "@/components/crm/page-header";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Brand overview" };

const NOT_LIVE = "Not live — pending provider approval";

export default async function BrandOverviewPage() {
  await requireDashboardWorkspace("/app/brand");
  const live = isFeatureEnabled("brandLive");
  const marketplaceLive = isFeatureEnabled("marketplaceLive");
  const marketplaceReads = isFeatureEnabled("marketplaceReadsLive");
  const localWrites = isFeatureEnabled("localCatalogWrites");
  const regionalMediaLive = isFeatureEnabled("regionalMediaLive");
  const regionalMediaReads = isFeatureEnabled("regionalMediaReadsLive");
  const campaignsLive = isFeatureEnabled("campaignsLive");
  const campaignsReads = isFeatureEnabled("campaignsReadsLive");
  const analyticsLive = isFeatureEnabled("analyticsLive");

  return (
    <Stack className="gap-8">
      <PageHeader
        title="Brand overview"
        description="Campaigns, discovery, shortlists, and media. Commercial live modules stay labeled — no invented inventory."
      />

      <ModuleStatusStrip
        items={[
          {
            id: "campaigns",
            label: "Campaigns",
            available: campaignsLive || localWrites,
            statusLabel: campaignsLive ? "Ready" : localWrites ? "Local drafts" : NOT_LIVE,
            detail: campaignsReads ? "Reads unlocked; commercial publish gated" : undefined,
          },
          {
            id: "marketplace",
            label: "Marketplace",
            available: marketplaceLive || localWrites,
            statusLabel: marketplaceLive ? "Ready" : localWrites ? "Local writes" : NOT_LIVE,
            detail: marketplaceReads ? "Reads + shortlist local; apply/pay commercial gated" : undefined,
          },
          {
            id: "regional",
            label: "Regional media",
            available: regionalMediaLive || localWrites,
            statusLabel: regionalMediaLive ? "Ready" : localWrites ? "Fixture path" : NOT_LIVE,
            detail: regionalMediaReads ? "Reads unlocked; prod CSV gated" : undefined,
          },
          {
            id: "approvals",
            label: "Approvals",
            available: live,
            statusLabel: live ? "Ready" : NOT_LIVE,
          },
          { id: "analytics", label: "Analytics", available: analyticsLive },
        ]}
      />

      <OverviewSection title="Campaign & media">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/brand/campaigns"
            title="Campaigns"
            description={
              localWrites
                ? "List + draft persistence enabled locally; commercial publish gated."
                : "Wizard, briefs, budgets stay gated until campaigns are live."
            }
            locked={!campaignsReads && !localWrites}
          />
          <EntryLink
            href="/app/brand/creators"
            title="Discover creators"
            description="Schema-backed directory filters — empty until opted-in profiles exist."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/brand/shortlist"
            title="Shortlist"
            description="Save directory creators to this workspace (local catalog writes)."
            locked={!marketplaceReads && !localWrites}
          />
          <EntryLink
            href="/app/brand/regional-media"
            title="Regional media"
            description="Directory reads + fixture import path; authorized Gujarat CSV still owner-gated."
            locked={!regionalMediaReads && !localWrites}
          />
          <EntryLink
            href="/app/brand/analytics"
            title="Analytics"
            description="Tenant-scoped metrics only — none fabricated."
            locked={!analyticsLive}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
