import type { Metadata } from "next";
import { CrmStubPage } from "@/lib/crm-stub";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Leads" };

export default async function LeadsPage() {
  await requireDashboardWorkspace("/app/leads");
  return (
    <CrmStubPage
      title="Leads"
      description="Lead list and mutations arrive in the Lead CRM epic. Navigation is visible; writes stay gated."
    />
  );
}
