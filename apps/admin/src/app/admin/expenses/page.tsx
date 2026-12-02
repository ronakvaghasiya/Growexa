import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:write");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        description="Operating expense ledger — schema not shipped."
      />
      <GatedPanel
        title="Expenses unavailable"
        description="No expense table or approvals workflow exists yet. This surface stays empty until a real cost ledger lands — no fabricated burn figures."
        badge="Unavailable"
      />
    </div>
  );
}
