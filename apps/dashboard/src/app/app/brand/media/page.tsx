import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Media booking" };

/** Legacy brand media path — redirects to regional media workspace. */
export default async function BrandMediaPage() {
  await requireDashboardWorkspace("/app/brand/media");
  const live = isFeatureEnabled("regionalMediaLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Media</h1>
      <GatedPanel
        title={live ? "Use regional media directory" : "Regional media marketplace deferred"}
        description="Regional media booking lives under /app/brand/regional-media. Live bookings stay off until regional media is enabled."
        badge={live ? "Redirect" : "Not live — pending provider approval"}
      />
      <Link href="/app/brand/regional-media">
        <Button variant="outline" size="sm">
          Open regional media
        </Button>
      </Link>
    </div>
  );
}
