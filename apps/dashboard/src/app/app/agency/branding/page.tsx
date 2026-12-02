import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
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
      <GatedPanel
        title="White-label branding gated"
        description="Branding configuration requires agencyClientsLive."
      />
    );
  }

  const defaults = defaultBranding(workspace.active.organizationId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Branding</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Approved agency branding for reports. Logo uploads validated; required disclosures
          preserved; no unlicensed remote white labeling.
        </p>
      </div>

      <dl className="divide-y divide-border border-y border-border text-sm">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">White-label</dt>
          <dd className="text-ink">{defaults.whiteLabelEnabled ? "On" : "Off"}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Disclosure</dt>
          <dd className="max-w-md text-right text-ink">{defaults.disclosureText}</dd>
        </div>
      </dl>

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
