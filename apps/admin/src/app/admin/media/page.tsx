import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";

export default async function Page() {
  await requireAdminSession("admin:media:read");
  const live = isAdminFeatureEnabled("regionalMediaLive");
  return (
    <div>
      <PageHeader
        title="Regional media"
        description="Privileged surface — ownership verification, import preview, and moderation. Live actions gated."
      />
      <GatedPanel
        title={live ? "No media pages in queue" : "Regional media unavailable"}
        description={
          live
            ? "Honest empty — verified pages and import batches appear after authorized sources land."
            : "Schema ships (SCRUM-18). Ownership evidence, reject/revoke audit, and import stay off until regionalMediaLive. Queue empty — no fabricated pages."
        }
        badge={live ? "Empty" : "Schema gated"}
      />
    </div>
  );
}
