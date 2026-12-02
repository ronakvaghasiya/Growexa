import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:creators:moderate");
  return (
    <div className="space-y-6">
      <PageHeader title="Moderation" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Moderation unavailable"
        description="Abuse report queue is empty until marketplace moderation schema exists."
        badge="Unavailable"
      />
    </div>
  );
}
