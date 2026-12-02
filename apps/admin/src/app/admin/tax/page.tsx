import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:read");
  return (
    <div className="space-y-6">
      <PageHeader title="Tax reporting" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Tax reporting unavailable"
        description="GST and income-tax planning summaries require finance ledgers + CA review. No automatic filing."
        badge="Unavailable"
      />
    </div>
  );
}
