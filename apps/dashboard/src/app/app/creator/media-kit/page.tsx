import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media kit" };

export default async function CreatorMediaKitPage() {
  await requireDashboardWorkspace("/app/creator/media-kit");
  const live = isFeatureEnabled("marketplaceLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Media kit</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Shareable kit from authorized profile + dated, source-labeled metrics. Revocable links.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Media kit gated"
          description="Share links and public kits stay off until marketplace activation. Self-reported metrics stay labeled — never shown as verified."
          badge="Not live — pending provider approval"
        />
      ) : (
        <EmptyState
          title="No media kit yet"
          description="Publish a profile first. Metrics require an explicit source label and measurement date."
          action={<Badge variant="warning">Empty</Badge>}
        />
      )}
    </Stack>
  );
}
