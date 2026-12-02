import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { GatedPanel, OverviewSection } from "@/components/gated-panel";
import { ModuleStatusStrip } from "@/components/module-status";
import { EntryLink } from "@/components/overview-cards";
import { PageHeader } from "@/components/crm/page-header";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Brand overview" };

export default async function BrandOverviewPage() {
  await requireDashboardWorkspace("/app/brand");
  const live = isFeatureEnabled("brandLive");
  const marketplaceLive = isFeatureEnabled("marketplaceLive");
  const regionalMediaLive = isFeatureEnabled("regionalMediaLive");
  const campaignsLive = isFeatureEnabled("campaignsLive");
  const analyticsLive = isFeatureEnabled("analyticsLive");
  const anyLive = marketplaceLive || regionalMediaLive || campaignsLive || live;

  return (
    <Stack className="gap-8">
      <PageHeader
        title="Brand overview"
        description="Campaigns, discovery, spend, and media booking unlock when those modules are enabled. Directory stays empty until activation — no invented inventory."
      />

      <ModuleStatusStrip
        items={[
          { id: "campaigns", label: "Campaigns", available: campaignsLive },
          { id: "marketplace", label: "Marketplace", available: marketplaceLive },
          { id: "regional", label: "Regional media", available: regionalMediaLive },
          { id: "approvals", label: "Approvals", available: live },
          { id: "analytics", label: "Analytics", available: analyticsLive },
        ]}
      />

      {!anyLive ? (
        <GatedPanel
          title="Brand growth tools unavailable"
          description="Campaigns, creator discovery, and regional booking stay unavailable until those modules are activated for this environment. Tenant-scoped metrics only — none fabricated."
          badge="Modules unavailable"
        />
      ) : null}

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
            description="Directory stays empty until marketplace is enabled."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/brand/shortlist"
            title="Shortlist"
            description="Tenant-scoped shortlist unavailable until marketplace activation."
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
