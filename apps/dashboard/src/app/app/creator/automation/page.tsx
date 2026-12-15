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
        title="Creator automation unavailable"
        description="Meta-scale creator automation, unified social inbox, and embedded visual/n8n builders stay Unavailable until Meta App Review and commercial rights clear. No simulated live sends."
        badge="Unavailable — pending provider approval"
      />
    </div>
  );
}
