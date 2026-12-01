import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:write");
  return (
    <div>
      <PageHeader title="Expenses" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Expenses unavailable"
        description="Expense ledger is deferred pending CA / COST_MODEL. No sensitive invoice payloads."
        badge="Finance deferred"
      />
    </div>
  );
}
