import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:media:read");
  return (
    <div>
      <PageHeader title="Regional media" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Regional media unavailable"
        description="Ownership evidence and moderation require the regional media schema. Queue stays empty — no fabricated pages."
        badge="Schema gated"
      />
    </div>
  );
}
