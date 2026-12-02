import { requireAdminSession } from "@/lib/session";
import { GatedPanel, PageHeader } from "@/components/gated-panel";

export default async function Page() {
  await requireAdminSession("admin:support:read");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Support"
        description="Support ticket queue — backend not provisioned."
      />
      <GatedPanel
        title="Support tickets unavailable"
        description="No support_tickets schema or inbox backend. Do not treat this page as a live helpdesk."
        badge="Unavailable"
      />
    </div>
  );
}
