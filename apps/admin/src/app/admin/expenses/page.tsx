import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:write");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        description="Privileged surface — live actions gated until backends and approvals exist."
      />
      <GatedPanel
        title="Expenses unavailable"
        description="Expense ledger stays unavailable until finance review. No sensitive invoice payloads."
        badge="Unavailable"
      />
    </div>
  );
}
