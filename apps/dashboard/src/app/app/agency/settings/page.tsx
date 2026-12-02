import type { Metadata } from "next";
import { EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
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
      <div className="space-y-6">
        <PageHeader title="Agency settings" description="Workspace context for agency delivery." />
        <GatedPanel
          title="Agency settings unavailable"
          description="Agency workspace settings stay unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agency settings"
        description={`Authorized workspace context for ${org.name}. Membership boundaries enforced server-side.`}
      />

      <SectionPanel title="Workspace">
        <dl className="divide-y divide-border text-sm">
          <div className="flex justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="text-ink-muted">Workspace</dt>
            <dd className="font-medium text-ink">{org.name}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-muted">Slug</dt>
            <dd className="font-mono text-ink">{org.slug}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-muted">Your role</dt>
            <dd className="capitalize text-ink">{workspace.active.role}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5 last:pb-0">
            <dt className="text-ink-muted">Memberships</dt>
            <dd className="text-ink">{workspace.memberships.length}</dd>
          </div>
        </dl>
      </SectionPanel>

      {!dashboardSupabaseReady() ? (
        <EmptyState
          title="Settings persistence unavailable"
          description="Database keys missing — workspace cookie switcher still requires explicit membership; no invented settings."
        />
      ) : (
        <EmptyState
          title="No custom settings yet"
          description="Timezone and display name persist to agency workspace settings when saved. Defaults apply until then."
        />
      )}
    </div>
  );
}
