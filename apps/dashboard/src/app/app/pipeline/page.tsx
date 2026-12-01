import type { Metadata } from "next";
import { CrmStubPage } from "@/lib/crm-stub";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Pipeline" };

export default async function PipelinePage() {
  await requireDashboardWorkspace("/app/pipeline");
  return (
    <CrmStubPage
      title="Pipeline"
      description="Stage board/table ships with Lead CRM. No mock stage cards."
    />
  );
}
