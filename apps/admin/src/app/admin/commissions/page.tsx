import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:billing:write");
  return (
    <div className="space-y-6">
      <PageHeader title="Commissions" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Commissions unavailable"
        description="Marketplace commission rules require marketplace + billing backends. No retroactive fees UI."
        badge="Unavailable"
      />
    </div>
  );
}
