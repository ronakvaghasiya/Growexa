import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:billing:read");
  return (
    <div className="space-y-6">
      <PageHeader title="Pricing" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Pricing unavailable"
        description="Monthly/yearly pricing uses integer minor units once approved. No live price claims."
        badge="Unavailable"
      />
    </div>
  );
}
