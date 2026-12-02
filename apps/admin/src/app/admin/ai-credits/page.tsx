import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:write");
  return (
    <div className="space-y-6">
      <PageHeader title="AI credits" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="AI credits unavailable"
        description="Append-only credit ledger adjustments wait for credits backend."
        badge="Unavailable"
      />
    </div>
  );
}
