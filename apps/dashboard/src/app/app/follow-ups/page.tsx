import type { Metadata } from "next";
import { CrmStubPage } from "@/lib/crm-stub";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Follow-ups" };

export default async function FollowUpsPage() {
  await requireDashboardWorkspace("/app/follow-ups");
  return (
    <CrmStubPage
      title="Follow-ups"
      description="Due / overdue / upcoming follow-ups appear when CRM tasks exist."
    />
  );
}
