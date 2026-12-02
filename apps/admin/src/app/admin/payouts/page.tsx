import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:write");
  return (
    <div className="space-y-6">
      <PageHeader title="Payouts" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Payouts unavailable"
        description="Payout review requires verified marketplace provider — no internal escrow."
        badge="Unavailable"
      />
    </div>
  );
}
