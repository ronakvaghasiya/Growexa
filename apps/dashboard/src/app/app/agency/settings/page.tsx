import type { Metadata } from "next";
import { Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyWorkspaceSettings } from "@/lib/agency/data";
import { upsertWorkspaceSettingsAction } from "@/lib/agency/workspace-actions";
import {
  AGENCY_TIMEZONE_OPTIONS,
  DEFAULT_WORKSPACE_TIMEZONE,
} from "@/lib/agency/workspace";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency settings" };

export default async function AgencySettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/agency/settings");
  const live = isFeatureEnabled("agencyClientsLive");
  const org = workspace.active.organization;
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const saved = params.saved === "1" || params.saved === "true";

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

  const { available, settings, persisted } = await loadAgencyWorkspaceSettings(
    workspace.active.organizationId,
  );

  const canWrite =
    org.orgType === "agency" &&
    (workspace.active.role === "owner" || workspace.active.role === "admin");

  const timezoneValue = settings.timezone || DEFAULT_WORKSPACE_TIMEZONE;
  const timezoneInList = (AGENCY_TIMEZONE_OPTIONS as readonly string[]).includes(timezoneValue);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agency settings"
        description={`Authorized workspace context for ${org.name}. Membership boundaries enforced server-side.`}
      />

      <ErrorBanner code={error} />
      {saved ? (
        <p className="text-sm text-success" role="status">
          Workspace settings saved.
        </p>
      ) : null}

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
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-muted">Memberships</dt>
            <dd className="text-ink">{workspace.memberships.length}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5 last:pb-0">
            <dt className="text-ink-muted">Settings</dt>
            <dd className="text-ink">{persisted ? "Custom settings saved" : "Using defaults"}</dd>
          </div>
        </dl>
      </SectionPanel>

      {!available ? (
        <EmptyState
          title="Settings persistence unavailable"
          description="Database keys missing — workspace cookie switcher still requires explicit membership; no invented settings."
        />
      ) : canWrite ? (
        <SectionPanel
          title="Workspace settings"
          description="Timezone, display name, and notes persist for this agency. Currency stays INR."
        >
          <form action={upsertWorkspaceSettingsAction} className="grid max-w-xl gap-3">
            <label className="grid gap-1 text-sm" htmlFor="display_name">
              <span className="font-medium">Display name</span>
              <Input
                id="display_name"
                name="display_name"
                maxLength={160}
                defaultValue={settings.displayName ?? ""}
                placeholder="Agency label for internal context"
              />
            </label>
            <label className="grid gap-1 text-sm" htmlFor="timezone">
              <span className="font-medium">Timezone</span>
              <select
                id="timezone"
                name="timezone"
                defaultValue={timezoneInList ? timezoneValue : timezoneValue}
                className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink"
                required
              >
                {!timezoneInList ? (
                  <option value={timezoneValue}>{timezoneValue}</option>
                ) : null}
                {AGENCY_TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm" htmlFor="notes">
              <span className="font-medium">Internal notes</span>
              <textarea
                id="notes"
                name="notes"
                rows={4}
                maxLength={4000}
                defaultValue={settings.notes ?? ""}
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"
                placeholder="Optional workspace notes (not shared with clients)"
              />
            </label>
            <p className="text-xs text-ink-muted">Default currency is INR and is not editable here.</p>
            <div>
              <Button type="submit" size="sm">
                Save settings
              </Button>
            </div>
          </form>
        </SectionPanel>
      ) : (
        <SectionPanel title="Workspace settings">
          <dl className="divide-y divide-border text-sm">
            <div className="flex justify-between gap-4 py-2.5 first:pt-0">
              <dt className="text-ink-muted">Display name</dt>
              <dd className="text-ink">{settings.displayName ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-ink-muted">Timezone</dt>
              <dd className="text-ink">{settings.timezone}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5 last:pb-0">
              <dt className="text-ink-muted">Notes</dt>
              <dd className="max-w-md text-right text-ink">{settings.notes ?? "—"}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-ink-muted">
            Only owners and admins can change workspace settings.
          </p>
        </SectionPanel>
      )}
    </div>
  );
}
