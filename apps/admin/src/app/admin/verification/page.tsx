import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:verification:review");
  return (
    <div>
      <PageHeader title="Verification" description="Privileged surface — live actions gated until backends and approvals exist." />
      <GatedPanel
        title="Verification unavailable"
        description="Creator/brand/media ownership evidence review is gated until verification schema and approvals land."
        badge="Schema gated"
      />
    </div>
  );
}
