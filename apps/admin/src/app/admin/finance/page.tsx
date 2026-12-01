import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:read");
  return (
    <div>
      <PageHeader title="Profit & loss" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Profit & loss unavailable"
        description="P&L dashboard deferred — Pending CA / COST_MODEL. No fabricated net profit."
        badge="Finance deferred"
      />
    </div>
  );
}
