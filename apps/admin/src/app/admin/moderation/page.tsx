import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";

export default async function Page() {
  await requireAdminSession("admin:creators:moderate");
  const live = isAdminFeatureEnabled("marketplaceLive");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Moderation"
        description="Abuse reports and content moderation for marketplace surfaces."
      />
      <GatedPanel
        title={live ? "Queue empty" : "Moderation unavailable"}
        description={
          live
            ? "Honest empty — no pending abuse reports."
            : "Abuse report queue waits on marketplaceLive. Creator directory remains readable under Creators."
        }
        badge={live ? "Empty" : "Unavailable"}
      />
    </div>
  );
}
