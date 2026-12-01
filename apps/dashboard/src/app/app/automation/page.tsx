import type { Metadata } from "next";
import { CrmStubPage } from "@/lib/crm-stub";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Automation" };

export default async function AutomationPage() {
  await requireDashboardWorkspace("/app/automation");
  return (
    <CrmStubPage
      title="Automation"
      description="Status stays Not connected / agency-managed. No fake Instagram connection."
    />
  );
}
