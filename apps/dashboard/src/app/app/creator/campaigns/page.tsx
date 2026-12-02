import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { getCampaignGates } from "@/lib/campaigns";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaign invites" };

export default async function CreatorCampaignsPage() {
  await requireDashboardWorkspace("/app/creator/campaigns");
  const live = isFeatureEnabled("campaignsLive");
  const gates = getCampaignGates();

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Campaign invites</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Invitations only for opted-in published profiles. Approved briefs only for participants.
        </p>
      </div>
      {!live ? (
        <GatedPanel
          title="Campaign invites gated"
          description="Schema ships; live invites require campaignsLive + GROWEXA_CAMPAIGN_INVITATIONS_LIVE."
          badge="MVP-deferred"
        />
      ) : null}
      <EmptyState
        title="No invitations"
        description="Honest empty — no unsolicited bulk invites."
        action={<Badge variant="warning">{live ? "Empty" : "Gated"}</Badge>}
      />
      <ul className="space-y-1 text-sm text-ink-muted">
        {gates.reasons.map((reason) => (
          <li key={reason}>· {reason}</li>
        ))}
      </ul>
    </Stack>
  );
}
