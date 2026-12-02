import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:write");
  return (
    <div className="space-y-6">
      <PageHeader title="Refunds" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Refunds unavailable"
        description="Refund execution waits for provider confirmation contracts. Never mark success early."
        badge="Unavailable"
      />
    </div>
  );
}
