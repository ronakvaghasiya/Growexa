import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:automation:read");
  return (
    <div className="space-y-6">
      <PageHeader title="Automation logs" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Automation logs unavailable"
        description="Workflow run logs and retries stay disabled until licensed automation backends exist."
        badge="Unavailable"
      />
    </div>
  );
}
