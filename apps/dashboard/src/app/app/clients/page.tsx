import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage() {
  await requireDashboardWorkspace("/app/clients");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Clients</h1>
      <EmptyState
        title="Add first client to start CRM"
        description="Client workspaces are not provisioned in this schema yet. Only authorized memberships appear in the workspace switcher."
      />
    </div>
  );
}
