import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Discover creators" };

export default async function BrandCreatorsPage() {
  await requireDashboardWorkspace("/app/brand/creators");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Discover</h1>
      <GatedPanel
        title="Creator discovery gated"
        description="Marketplace discovery is deferred until after agency Lead CRM pilots."
      />
    </div>
  );
}
