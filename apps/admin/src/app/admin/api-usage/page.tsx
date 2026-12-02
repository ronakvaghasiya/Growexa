import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:read");
  return (
    <div className="space-y-6">
      <PageHeader title="API usage" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="API usage unavailable"
        description="Per-tenant provider usage aggregation is unavailable until metering backend ships. No secrets in logs."
        badge="Unavailable"
      />
    </div>
  );
}
