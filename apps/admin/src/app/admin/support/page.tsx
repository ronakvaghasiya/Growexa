import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:support:read");
  return (
    <div className="space-y-6">
      <PageHeader title="Support tickets" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Support tickets unavailable"
        description="Support queue, assignment, and internal notes wait for ticket backend."
        badge="Unavailable"
      />
    </div>
  );
}
