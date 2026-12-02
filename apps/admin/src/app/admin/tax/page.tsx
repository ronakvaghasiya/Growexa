import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:finance:read");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Tax"
        description="GST / tax reporting waits on CA approval and billing profiles."
      />
      <GatedPanel
        title="Tax unavailable"
        description="Tax rates and filings are blocked until CA review. billing_profiles may exist per tenant, but this console will not invent GST summaries."
        badge="Unavailable"
      />
    </div>
  );
}
