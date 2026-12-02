import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:cms:read");
  return (
    <div className="space-y-6">
      <PageHeader title="CMS" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="CMS unavailable"
        description="Draft/publish CMS workflow is gated until content schema + publish permissions land."
        badge="Unavailable"
      />
    </div>
  );
}
