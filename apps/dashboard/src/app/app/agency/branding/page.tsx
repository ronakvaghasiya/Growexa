import type { Metadata } from "next";
import { Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyBranding } from "@/lib/agency/data";
import { upsertBrandingAction } from "@/lib/agency/branding-actions";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency branding" };

export default async function AgencyBrandingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/agency/branding");
  const live = isFeatureEnabled("agencyClientsLive");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const saved = params.saved === "1" || params.saved === "true";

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

  const { available, branding, persisted } = await loadAgencyBranding(
    workspace.active.organizationId,
  );

  const canWrite =
    workspace.active.organization.orgType === "agency" &&
    (workspace.active.role === "owner" || workspace.active.role === "admin");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branding"
        description="Tenant agency branding for reports. Logo paths stay storage-relative; required Growexa disclosures are preserved. This does not change Growexa product brand."
      />

      <ErrorBanner code={error} />
      {saved ? (
        <p className="text-sm text-success" role="status">
          Branding saved for this agency workspace.
        </p>
      ) : null}

      {!available ? (
        <EmptyState
          title="Branding persistence unavailable"
          description="Unavailable without a configured database. Defaults are not stored."
        />
      ) : (
        <>
          <SectionPanel title="Workspace">
            <dl className="divide-y divide-border text-sm">
              <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                <dt className="text-ink-muted">Agency workspace</dt>
                <dd className="font-medium text-ink">
                  {workspace.active.organization.name}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5 last:pb-0">
                <dt className="text-ink-muted">Status</dt>
                <dd className="text-ink">
                  {persisted ? "Custom branding saved" : "Using defaults"}
                </dd>
              </div>
            </dl>
          </SectionPanel>

          {canWrite ? (
            <SectionPanel title="Brand settings">
              <form action={upsertBrandingAction} className="grid max-w-xl gap-3">
                <label className="grid gap-1 text-sm" htmlFor="display_name">
                  <span className="font-medium">Brand display name</span>
                  <Input
                    id="display_name"
                    name="display_name"
                    maxLength={160}
                    defaultValue={branding.displayName ?? ""}
                    placeholder="Agency brand label for reports"
                  />
                </label>
                <label className="grid gap-1 text-sm" htmlFor="logo_storage_path">
                  <span className="font-medium">Logo storage path</span>
                  <Input
                    id="logo_storage_path"
                    name="logo_storage_path"
                    maxLength={500}
                    defaultValue={branding.logoStoragePath ?? ""}
                    placeholder="agencies/your-org/logo.png"
                  />
                  <span className="text-xs text-ink-muted">
                    Storage-relative only — remote URLs are rejected.
                  </span>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm" htmlFor="primary_color">
                    <span className="font-medium">Primary color</span>
                    <Input
                      id="primary_color"
                      name="primary_color"
                      maxLength={7}
                      defaultValue={branding.primaryColor ?? ""}
                      placeholder="#0B6E6A"
                      pattern="^#[0-9A-Fa-f]{6}$"
                    />
                  </label>
                  <label className="grid gap-1 text-sm" htmlFor="accent_color">
                    <span className="font-medium">Accent color</span>
                    <Input
                      id="accent_color"
                      name="accent_color"
                      maxLength={7}
                      defaultValue={branding.accentColor ?? ""}
                      placeholder="#3A4A5C"
                      pattern="^#[0-9A-Fa-f]{6}$"
                    />
                  </label>
                </div>
                <label className="grid gap-1 text-sm" htmlFor="disclosure_text">
                  <span className="font-medium">Disclosure</span>
                  <textarea
                    id="disclosure_text"
                    name="disclosure_text"
                    required
                    maxLength={1000}
                    rows={3}
                    defaultValue={branding.disclosureText}
                    className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"
                  />
                  <span className="text-xs text-ink-muted">
                    Must mention Growexa — required attribution for exports.
                  </span>
                </label>
                <label className="flex items-center gap-2 text-sm" htmlFor="white_label_enabled">
                  <input
                    id="white_label_enabled"
                    name="white_label_enabled"
                    type="checkbox"
                    defaultChecked={branding.whiteLabelEnabled}
                    className="h-4 w-4 rounded border-border"
                  />
                  <span className="font-medium">Enable white-label on reports</span>
                </label>
                <div>
                  <Button type="submit" size="sm">
                    Save branding
                  </Button>
                </div>
              </form>
            </SectionPanel>
          ) : (
            <EmptyState
              title="View only"
              description="Owner or admin role required to change agency branding."
            />
          )}

          {!persisted && canWrite ? (
            <EmptyState
              title="Using default branding"
              description="Save storage-relative logo path and hex colors when ready. Remote URLs are rejected."
            />
          ) : null}
        </>
      )}
    </div>
  );
}
