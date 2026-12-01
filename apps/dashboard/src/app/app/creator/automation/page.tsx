import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator automation" };

export default async function CreatorAutomationPage() {
  await requireDashboardWorkspace("/app/creator/automation");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Automation</h1>
      <GatedPanel
        title="Meta-scale automation blocked"
        description="Creator automation stays gated for compliance and pilot focus."
      />
    </div>
  );
}
