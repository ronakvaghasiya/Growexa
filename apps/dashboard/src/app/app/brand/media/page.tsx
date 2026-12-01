import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media booking" };

export default async function BrandMediaPage() {
  await requireDashboardWorkspace("/app/brand/media");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Media</h1>
      <GatedPanel
        title="Media booking deferred"
        description="Regional media marketplace is not part of the current pilot."
      />
    </div>
  );
}
