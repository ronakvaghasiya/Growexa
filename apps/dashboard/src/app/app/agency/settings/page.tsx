import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency settings" };

export default async function AgencySettingsPage() {
  const workspace = await requireDashboardWorkspace("/app/agency/settings");
  const live = isFeatureEnabled("agencyClientsLive");
  const org = workspace.active.organization;

  if (!live) {
    return (
      <GatedPanel
        title="Agency settings gated"
        description="Workspace settings ship with agencyClientsLive."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Agency settings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Authorized workspace context for {org.name}. Membership boundaries enforced server-side.
        </p>
      </div>

      <dl className="divide-y divide-border border-y border-border text-sm">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Workspace</dt>
          <dd className="font-medium text-ink">{org.name}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Slug</dt>
          <dd className="font-mono text-ink">{org.slug}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Your role</dt>
          <dd className="capitalize text-ink">{workspace.active.role}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Memberships</dt>
          <dd className="text-ink">{workspace.memberships.length}</dd>
        </div>
      </dl>

      {!dashboardSupabaseReady() ? (
        <EmptyState
          title="Settings persistence unavailable"
          description="Supabase keys missing — workspace cookie switcher still requires explicit membership; no invented settings."
        />
      ) : (
        <EmptyState
          title="No custom settings yet"
          description="Timezone and display name persist to agency_workspace_settings when saved. Defaults apply until then."
        />
      )}
    </div>
  );
}
