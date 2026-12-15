import type { Metadata } from "next";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Ownership verification" };

export default async function MediaVerificationPage() {
  await requireDashboardWorkspace("/app/media/verification");
  const live = isFeatureEnabled("regionalMediaLive");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Ownership verification</h1>
      <p className="text-sm text-ink-muted">
        Submit private evidence for admin review. Verified badge only after approval; reject/revoke
        are audited.
      </p>
      <GatedPanel
        title={live ? "No verification requests" : "Verification gated"}
        description={
          live
            ? "Evidence paths stay private — never exposed on directory DTOs."
            : "Verification submit stays off until regional media is enabled."
        }
        badge={live ? "Empty" : "Not live — pending provider approval"}
      />
    </div>
  );
}
