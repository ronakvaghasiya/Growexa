import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:billing:write");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Coupons"
        description="Discount codes require billing live + approved pricing."
      />
      <GatedPanel
        title="Coupons unavailable"
        description="No coupon table or redemption ledger exists. Coupon UI will not invent discount codes."
        badge="Unavailable"
      />
    </div>
  );
}
