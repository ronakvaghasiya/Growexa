import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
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
      <div className="space-y-6">
        <PageHeader
          title="Client reports"
          description="Sourced metrics only — no cross-client leakage."
        />
        <GatedPanel
          title="Client reports unavailable"
          description="Reporting stays unavailable until multi-client workspaces are enabled for authorized client scope."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client reports"
        description="Sourced metrics only — no cross-client leakage. Exports require authorization."
        actions={
          <Link href="/app/agency/branding">
            <Button variant="outline" size="sm">
              Branding
            </Button>
          </Link>
        }
      />
      <SectionPanel title="Reports">
        <EmptyState
          title={dashboardSupabaseReady() ? "No reports yet" : "Reports unavailable"}
          description={
            dashboardSupabaseReady()
              ? "Reports appear when authorized client metrics are submitted with a source label."
              : "Unavailable without a configured database — metrics are never fabricated."
          }
        />
      </SectionPanel>
    </div>
  );
}
