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
          Campaign, discovery, spend, and media booking — deferred after agency Lead CRM pilots.
          Marketplace discovery stays fail-closed (no invented inventory).
        </p>
      </div>

      <GatedPanel
        title="Brand tools ship after agency Lead CRM pilots"
        description="Campaign CTAs stay gated until campaignsLive. Tenant-scoped metrics only — none fabricated."
      />

      <OverviewSection title="Campaign & media">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/brand/campaigns"
            title="Campaigns"
            description="Wizard, briefs, budgets, deliverables — scaffolding; live fail-closed."
            locked={!campaignsLive}
          />
          <EntryLink
            href="/app/brand/creators"
            title="Creator discovery"
            description="Marketplace discovery MVP-deferred; honest empty directory."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/brand/shortlist"
            title="Shortlist"
            description="Tenant-scoped shortlist gated until marketplaceLive."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/brand/regional-media"
            title="Regional media"
            description="Gujarat directory scaffolding; live listings fail-closed."
            locked={!regionalMediaLive}
          />
          <EntryLink
            href="/app/brand/media"
            title="Media booking"
            description="Points at regional media scaffolding (SCRUM-18)."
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
