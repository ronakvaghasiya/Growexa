import type { Metadata } from "next";
import { Stack } from "@growexa/ui";
import { GatedPanel, OverviewSection } from "@/components/gated-panel";
import { EntryLink } from "@/components/overview-cards";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator overview" };

export default async function CreatorOverviewPage() {
  await requireDashboardWorkspace("/app/creator");
  const live = isFeatureEnabled("creatorLive");
  const studioLive = isFeatureEnabled("aiStudioLive");

  return (
    <Stack className="gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Creator overview</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Collaborations, automation, and earnings stay gated. AI Studio is available when keys and
          credits are configured — no fabricated follower metrics.
        </p>
      </div>

      {!studioLive ? (
        <GatedPanel
          title="Creator workspace not in current pilot"
          description="Talk to Growexa about Lead CRM for inquiry tracking. Creator surfaces stay gated until approval."
        />
      ) : null}

      <OverviewSection title="Entry points">
        <div className="divide-y divide-border border-y border-border">
          <EntryLink
            href="/app/creator/studio"
            title="AI Studio"
            description="Gated generation tools — live model calls require OPENAI_API_KEY and credits."
            locked={!studioLive}
          />
          <EntryLink
            href="/app/creator/collabs"
            title="Collaborations"
            description="Marketplace-adjacent; deferred."
            locked={!live}
          />
          <EntryLink
            href="/app/creator/automation"
            title="Automation"
            description="Meta-scale automation blocked for pilot."
            locked={!live}
          />
          <EntryLink
            href="/app/creator/analytics"
            title="Analytics"
            description="Verified automation rollups; Meta insights stay gated."
            locked={!isFeatureEnabled("analyticsLive")}
          />
          <EntryLink
            href="/app/settings/subscription"
            title="Earnings / plan"
            description="No invented earnings — billing overview when entitlement service exists."
            locked={!isFeatureEnabled("billingLive")}
          />
        </div>
      </OverviewSection>
    </Stack>
  );
}
