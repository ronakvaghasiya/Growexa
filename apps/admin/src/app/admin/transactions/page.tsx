import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:read");
  return (
    <div className="space-y-6">
      <PageHeader title="Transactions" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Transactions unavailable"
        description="Read-only payment ledger requires an approved payments provider. No card data is shown."
        badge="Unavailable"
      />
    </div>
  );
}
