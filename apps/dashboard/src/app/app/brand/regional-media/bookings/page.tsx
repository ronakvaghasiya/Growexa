import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { getRegionalMediaGates } from "@/lib/regional-media";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Regional media bookings" };

export default async function BrandRegionalMediaBookingsPage() {
  await requireDashboardWorkspace("/app/brand/regional-media/bookings");
  const live = isFeatureEnabled("regionalMediaLive");
  const gates = getRegionalMediaGates();

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Bookings</h1>
      <p className="text-sm text-ink-muted">
        Book from quotes with owner accept. Idempotent; price snapshot; no payment before provider.
      </p>
      <GatedPanel
        title={gates.bookingsAllowed ? "No bookings" : "Bookings gated"}
        description={
          gates.bookingsAllowed
            ? "Honest empty ledger — bookings appear after quote conversion."
            : "Requires regionalMediaLive + GROWEXA_REGIONAL_MEDIA_BOOKINGS_LIVE. Payments stay off until provider."
        }
        badge={live ? "Gated" : "MVP-deferred"}
      />
    </div>
  );
}
