import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Approvals" };

export default async function BrandApprovalsPage() {
  await requireDashboardWorkspace("/app/brand/approvals");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Approvals</h1>
      <GatedPanel
        title="Approvals not enabled"
        description="Brand approval workflows remain gated."
      />
    </div>
  );
}
