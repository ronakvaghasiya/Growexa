import { Badge, EmptyState } from "@growexa/ui";
import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";

export default async function Page() {
  await requireAdminSession("admin:verification:review");
  const queueLive = isAdminFeatureEnabled("verificationQueueLive");
  const marketplaceLive = isAdminFeatureEnabled("marketplaceLive");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verification"
        description="Ownership evidence review queue. Private evidence paths only — no fake verification badges."
      />
      {!queueLive || !marketplaceLive ? (
        <GatedPanel
          title="Verification queue gated"
          description="Creator verification review is not enabled. Live review requires marketplace and verification queue flags. Status and rejection reason are audited when enabled."
          badge="Marketplace gated"
        />
      ) : (
        <EmptyState
          title="Queue empty"
          description="Honest empty — no pending verification submissions."
          action={<Badge variant="warning">Empty</Badge>}
        />
      )}
    </div>
  );
}
