import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { defaultBranding } from "@/lib/agency/branding";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency branding" };

export default async function AgencyBrandingPage() {
  const workspace = await requireDashboardWorkspace("/app/agency/branding");
  const live = isFeatureEnabled("agencyClientsLive");

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Branding"
          description="Approved agency branding for client reports."
        />
        <GatedPanel
          title="White-label branding unavailable"
          description="Branding configuration stays unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  const defaults = defaultBranding(workspace.active.organizationId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branding"
        description="Approved agency branding for reports. Logo uploads validated; required disclosures preserved; no unlicensed remote white labeling."
      />

      <SectionPanel title="Defaults">
        <dl className="divide-y divide-border text-sm">
          <div className="flex justify-between gap-4 py-2.5 first:pt-0">
            <dt className="text-ink-muted">White-label</dt>
            <dd className="text-ink">{defaults.whiteLabelEnabled ? "On" : "Off"}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5 last:pb-0">
            <dt className="text-ink-muted">Disclosure</dt>
            <dd className="max-w-md text-right text-ink">{defaults.disclosureText}</dd>
          </div>
        </dl>
      </SectionPanel>

      {!dashboardSupabaseReady() ? (
        <EmptyState
          title="Branding persistence unavailable"
          description="Unavailable without a configured database. Defaults shown above are not stored."
        />
      ) : (
        <EmptyState
          title="Using default branding"
          description="Upload a storage-relative logo and hex colors when ready. Remote URLs are rejected."
        />
      )}
    </div>
  );
}
