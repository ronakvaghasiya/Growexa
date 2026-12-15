import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { GatedPanel, OverviewSection } from "@/components/gated-panel";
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
  const regionalMediaLive = isFeatureEnabled("regionalMediaLive");
  const regionalMediaReads = isFeatureEnabled("regionalMediaReadsLive");
  const campaignsLive = isFeatureEnabled("campaignsLive");
  const campaignsReads = isFeatureEnabled("campaignsReadsLive");
  const analyticsLive = isFeatureEnabled("analyticsLive");
  const anyLive = marketplaceLive || regionalMediaLive || campaignsLive || live;

  return (
    <Stack className="gap-8">
      <PageHeader
        title="Brand overview"
        description="Campaigns, discovery, spend, and media booking unlock when those modules are live. Directory stays empty until activation — no invented inventory."
      />

      <ModuleStatusStrip
        items={[
          {
            id: "campaigns",
            label: "Campaigns",
            available: campaignsLive,
            statusLabel: campaignsLive ? "Ready" : NOT_LIVE,
            detail: campaignsReads ? "Reads unlocked; create/settle gated" : undefined,
          },
          {
            id: "marketplace",
            label: "Marketplace",
            available: marketplaceLive,
            statusLabel: marketplaceLive ? "Ready" : NOT_LIVE,
            detail: marketplaceReads ? "Reads unlocked; apply/pay gated" : undefined,
          },
          {
            id: "regional",
            label: "Regional media",
            available: regionalMediaLive,
            statusLabel: regionalMediaLive ? "Ready" : NOT_LIVE,
            detail: regionalMediaReads ? "Reads unlocked; book/import gated" : undefined,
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

      {!anyLive ? (
        <GatedPanel
          title="Brand growth tools not live"
          description="Create/send/pay stay gated. Read shells show honest empties when unlocked — tenant-scoped metrics only, none fabricated. Gujarat invent import stays off."
          badge={NOT_LIVE}
        />
      ) : null}

      <OverviewSection title="Campaign & media">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/brand/campaigns"
            title="Campaigns"
            description="Wizard, briefs, budgets, and deliverables stay gated until campaigns are live."
            locked={!campaignsReads}
          />
          <EntryLink
            href="/app/brand/creators"
            title="Creator discovery"
            description="Directory reads show honest empty until marketplace is live."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/brand/shortlist"
            title="Shortlist"
            description="Tenant-scoped shortlist mutations gated until marketplace live."
            locked={!marketplaceReads}
          />
          <EntryLink
            href="/app/brand/regional-media"
            title="Regional media"
            description="Regional directory stays empty until live; no Gujarat invent import."
            locked={!regionalMediaReads}
          />
          <EntryLink
            href="/app/brand/media"
            title="Media booking"
            description="Booking stays gated; reads show honest empty."
            locked={!regionalMediaReads}
          />
          <EntryLink
            href="/app/brand/approvals"
            title="Approvals"
            description="Approval workflow unavailable until brand tools are enabled."
            locked={!live}
          />
          <EntryLink
            href="/app/brand/analytics"
            title="Analytics"
            description="Ledger spend rollups; GA4/Meta insights stay unavailable without credentials."
            locked={!analyticsLive}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
