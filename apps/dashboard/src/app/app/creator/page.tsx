import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { GatedPanel, OverviewSection } from "@/components/gated-panel";
import { ModuleStatusStrip } from "@/components/module-status";
import { EntryLink } from "@/components/overview-cards";
import { PageHeader } from "@/components/crm/page-header";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator overview" };

export default async function CreatorOverviewPage() {
  await requireDashboardWorkspace("/app/creator");
  const live = isFeatureEnabled("creatorLive");
  const studioLive = isFeatureEnabled("aiStudioLive");
  const marketplaceLive = isFeatureEnabled("marketplaceLive");
  const campaignsLive = isFeatureEnabled("campaignsLive");
  const analyticsLive = isFeatureEnabled("analyticsLive");

  return (
    <Stack className="gap-8">
      <PageHeader
        title="Creator overview"
        description="AI Studio, marketplace, and automation for your workspace. Unavailable modules stay empty — no fabricated followers or earnings."
      />

      <ModuleStatusStrip
        items={[
          { id: "studio", label: "AI Studio", available: studioLive },
          { id: "marketplace", label: "Marketplace", available: marketplaceLive },
          { id: "campaigns", label: "Campaigns", available: campaignsLive },
          { id: "automation", label: "Automation", available: live },
          { id: "analytics", label: "Analytics", available: analyticsLive },
        ]}
      />

      {!marketplaceLive ? (
        <GatedPanel
          title="Marketplace not live yet"
          description="Profile, services, media kit, collaborations, and earnings stay unavailable until marketplace activation. AI Studio remains available when configured."
          badge="Marketplace unavailable"
        />
      ) : null}

      <OverviewSection title="Tools">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/creator/studio"
            title="AI Studio"
            description="Generation tools stay unavailable until an AI provider and credits are configured."
            locked={!studioLive}
          />
          <EntryLink
            href="/app/creator/profile"
            title="Marketplace profile"
            description="Profile editing is unavailable until marketplace is enabled."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/services"
            title="Services"
            description="Listings unavailable; no seeded rates."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/media-kit"
            title="Media kit"
            description="Share links unavailable; metrics are source-labeled when live."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/collabs"
            title="Campaign applications"
            description="Applications open when marketplace and campaigns are enabled."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/earnings"
            title="Earnings"
            description="Empty ledger until settlement — no invented balances."
            locked={!marketplaceLive}
          />
          <EntryLink
            href="/app/creator/automation"
            title="Automation"
            description="Instagram and WhatsApp automation stay unavailable until provider approval."
            locked={!live}
          />
          <EntryLink
            href="/app/creator/analytics"
            title="Analytics"
            description="Verified automation rollups; Meta insights stay unavailable without credentials."
            locked={!analyticsLive}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
