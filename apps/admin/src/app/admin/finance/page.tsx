import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:read");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Profit & loss"
        description="Platform P&L requires a real finance ledger and CA review — never invent revenue."
      />
      <GatedPanel
        title="Profit & loss unavailable"
        description="No P&L numbers are shown. Revenue remains ₹0 until an approved ledger and financeLive gate exist. Billing event tables under Transactions are not a substitute for P&L."
        badge="Unavailable"
      />
    </div>
  );
}
