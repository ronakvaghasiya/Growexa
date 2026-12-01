import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Collaborations" };

export default async function CreatorCollabsPage() {
  await requireDashboardWorkspace("/app/creator/collabs");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Collaborations</h1>
      <GatedPanel
        title="Collaborations deferred"
        description="Marketplace-adjacent collaborations are not enabled in the pilot."
      />
    </div>
  );
}
