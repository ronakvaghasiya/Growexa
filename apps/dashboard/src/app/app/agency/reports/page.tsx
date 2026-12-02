import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Client reports" };

export default async function AgencyReportsPage() {
  await requireDashboardWorkspace("/app/agency/reports");
  const live = isFeatureEnabled("agencyClientsLive");

  if (!live) {
    return (
      <GatedPanel
        title="Client reports gated"
        description="Reporting requires agencyClientsLive and authorized client scope."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Client reports</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Sourced metrics only — no cross-client leakage. Exports require authorization.
          </p>
        </div>
        <Link href="/app/agency/branding">
          <Button variant="outline" size="sm">
            Branding
          </Button>
        </Link>
      </div>
      <EmptyState
        title={dashboardSupabaseReady() ? "No reports yet" : "Reports unavailable"}
        description={
          dashboardSupabaseReady()
            ? "Reports appear when authorized client metrics are submitted with a source label."
            : "Unavailable without a configured database — metrics are never fabricated."
        }
      />
    </div>
  );
}
