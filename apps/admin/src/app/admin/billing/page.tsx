import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:billing:read");
  return (
    <div>
      <PageHeader title="Billing" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Billing unavailable"
        description="Billing admin deferred — no live charges UI."
        badge="Deferred"
      />
    </div>
  );
}
