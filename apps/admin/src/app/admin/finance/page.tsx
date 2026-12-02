import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:read");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Profit & loss"
        description="Privileged surface — live actions gated until backends and approvals exist."
      />
      <GatedPanel
        title="Profit & loss unavailable"
        description="P&L stays unavailable until finance review and cost model approval. No fabricated net profit."
        badge="Unavailable"
      />
    </div>
  );
}
