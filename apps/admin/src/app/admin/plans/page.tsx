import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:billing:read");
  return (
    <div className="space-y-6">
      <PageHeader title="Subscription plans" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Subscription plans unavailable"
        description="Versioned plan definitions stay unavailable until billing backend + founder/CA approval."
        badge="Unavailable"
      />
    </div>
  );
}
