import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { GatedPanel, OverviewSection } from "@/components/gated-panel";
import { EntryLink } from "@/components/overview-cards";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Brand overview" };

export default async function BrandOverviewPage() {
  await requireDashboardWorkspace("/app/brand");
  const live = isFeatureEnabled("brandLive");
  const marketplaceLive = isFeatureEnabled("marketplaceLive");
  const regionalMediaLive = isFeatureEnabled("regionalMediaLive");
  const campaignsLive = isFeatureEnabled("campaignsLive");

  return (
    <Stack className="gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Brand overview</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Campaign, discovery, spend, and media booking unlock when those modules are enabled.
          Marketplace discovery stays unavailable until activation (no invented inventory).
        </p>
      </div>

      <GatedPanel
        title="Brand tools not enabled yet"
        description="Campaign actions stay gated until campaigns are enabled. Tenant-scoped metrics only — none fabricated."
      />

      <OverviewSection title="Campaign & media">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/brand/campaigns"
            title="Campaigns"
            description="Wizard, briefs, budgets, and deliverables stay unavailable until campaigns are enabled."
            locked={!campaignsLive}
          />
          <EntryLink
            href="/app/brand/creators"
            title="Creator discovery"
            description="Creator discovery is unavailable. Directory stays empty until marketplace is enabled."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/brand/shortlist"
            title="Shortlist"
            description="Tenant-scoped shortlist gated until marketplace activation."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/brand/regional-media"
            title="Regional media"
            description="Gujarat regional directory stays empty until regional media is enabled."
            locked={!regionalMediaLive}
          />
          <EntryLink
            href="/app/brand/media"
            title="Media booking"
            description="Opens the regional media booking workspace when enabled."
            locked={!regionalMediaLive}
          />
          <EntryLink
            href="/app/brand/approvals"
            title="Approvals"
            description="Approval workflow not enabled."
            locked={!live}
          />
          <EntryLink
            href="/app/brand/analytics"
            title="Analytics"
            description="Ledger spend rollups; GA4/Meta insights stay gated."
            locked={!isFeatureEnabled("analyticsLive")}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
