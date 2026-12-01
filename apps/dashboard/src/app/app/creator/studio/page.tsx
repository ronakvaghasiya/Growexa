import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "AI Studio" };

export default async function CreatorStudioPage() {
  await requireDashboardWorkspace("/app/creator/studio");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">AI Studio</h1>
      <GatedPanel
        title="AI Studio is out of MVP"
        description="Locked for cost and scope. Creator overview remains available as an empty pilot gate."
      />
    </div>
  );
}
