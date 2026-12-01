import type { Metadata } from "next";
import { CrmStubPage } from "@/lib/crm-stub";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  await requireDashboardWorkspace("/app/reports");
  return (
    <CrmStubPage
      title="Reports"
      description="Basic counts and CSV export land with Lead CRM. No fabricated metrics."
    />
  );
}
