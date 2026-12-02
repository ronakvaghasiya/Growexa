import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyClientLinks, loadAgencyReports } from "@/lib/agency/data";
import {
  createReportAction,
  updateReportStatusAction,
} from "@/lib/agency/report-actions";
import { allowedReportTransitions } from "@/lib/agency/reports";
import type { AgencyReportStatus } from "@/lib/agency/types";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Client reports" };

const STATUS_LABEL: Record<AgencyReportStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

const ACTION_LABEL: Partial<Record<AgencyReportStatus, string>> = {
  published: "Publish",
  archived: "Archive",
};

const SOURCE_OPTIONS = [
  { value: "self_reported", label: "Self-reported (no verified metrics)" },
  { value: "crm_export", label: "CRM export" },
  { value: "linked_client", label: "Linked client data" },
] as const;

export default async function AgencyReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/agency/reports");
  const live = isFeatureEnabled("agencyClientsLive");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const created = params.created === "1" || params.created === "true";
  const updated = params.updated === "1" || params.updated === "true";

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

  const [{ available: linksAvailable, links }, { available, reports }] =
    await Promise.all([
      loadAgencyClientLinks(workspace.active.organizationId),
      loadAgencyReports(workspace.active.organizationId),
    ]);

  const canWrite =
    workspace.active.organization.orgType === "agency" &&
    (workspace.active.role === "owner" || workspace.active.role === "admin");

  const active = reports.filter((r) => r.status !== "archived");
  const archived = reports.filter((r) => r.status === "archived");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client reports"
        description="Sourced metrics only — no cross-client leakage. Drafts stay private until published; empty metrics stay honest."
        actions={
          <Link href="/app/agency/branding">
            <Button variant="outline" size="sm">
              Branding
            </Button>
          </Link>
        }
      />

      <ErrorBanner code={error} />
      {created ? (
        <p className="text-sm text-success" role="status">
          Report draft saved — metrics stay empty until sourced.
        </p>
      ) : null}
      {updated ? (
        <p className="text-sm text-success" role="status">
          Report status updated.
        </p>
      ) : null}

      {!available || !linksAvailable ? (
        <EmptyState
          title="Reports unavailable"
          description="Unavailable without a configured database — metrics are never fabricated."
        />
      ) : (
        <>
          {canWrite ? (
            <SectionPanel title="Create report">
              {links.length === 0 ? (
                <EmptyState
                  title="No linked clients"
                  description="Link a client workspace first, then create a sourced report draft."
                />
              ) : (
                <form action={createReportAction} className="grid max-w-xl gap-3">
                  <label className="grid gap-1 text-sm" htmlFor="client_organization_id">
                    <span className="font-medium">Linked client</span>
                    <select
                      id="client_organization_id"
                      name="client_organization_id"
                      required
                      className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink"
                      defaultValue={links[0]?.clientOrganizationId}
                    >
                      {links.map((link) => (
                        <option key={link.id} value={link.clientOrganizationId}>
                          {link.displayName ?? link.clientOrganizationId}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm" htmlFor="title">
                    <span className="font-medium">Title</span>
                    <Input
                      id="title"
                      name="title"
                      maxLength={200}
                      required
                      placeholder="Monthly delivery summary"
                    />
                  </label>
                  <label className="grid gap-1 text-sm" htmlFor="source_label">
                    <span className="font-medium">Source label</span>
                    <select
                      id="source_label"
                      name="source_label"
                      required
                      className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink"
                      defaultValue="self_reported"
                    >
                      {SOURCE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm" htmlFor="period_start">
                      <span className="font-medium">Period start (optional)</span>
                      <Input id="period_start" name="period_start" type="date" />
                    </label>
                    <label className="grid gap-1 text-sm" htmlFor="period_end">
                      <span className="font-medium">Period end (optional)</span>
                      <Input id="period_end" name="period_end" type="date" />
                    </label>
                  </div>
                  <p className="text-xs text-ink-muted">
                    Metrics stay empty on create — no invented GMV or campaign numbers.
                  </p>
                  <div>
                    <Button type="submit" size="sm">
                      Create draft
                    </Button>
                  </div>
                </form>
              )}
            </SectionPanel>
          ) : null}

          <SectionPanel title="Active reports">
            {active.length === 0 ? (
              <EmptyState
                title="No reports yet"
                description="Reports appear when authorized client metrics are submitted with a source label."
              />
            ) : (
              <ul className="divide-y divide-border">
                {active.map((report) => {
                  const next = allowedReportTransitions(report.status);
                  return (
                    <li
                      key={report.id}
                      className="flex flex-wrap items-start justify-between gap-3 px-0 py-3 text-sm first:pt-0 last:pb-0"
                    >
                      <div>
                        <div className="font-medium text-ink">{report.title}</div>
                        <div className="text-xs text-ink-muted">
                          {report.clientDisplayName ?? "Linked client"} ·{" "}
                          {STATUS_LABEL[report.status]} · source{" "}
                          {report.sourceLabel}
                          {report.metrics
                            ? ` · ${Object.keys(report.metrics).length} metric keys`
                            : " · no metrics"}
                        </div>
                      </div>
                      {canWrite && next.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {next.map((status) => (
                            <form key={status} action={updateReportStatusAction}>
                              <input type="hidden" name="report_id" value={report.id} />
                              <input type="hidden" name="to_status" value={status} />
                              <Button
                                type="submit"
                                size="sm"
                                variant={
                                  status === "archived"
                                    ? "ghost"
                                    : status === "published"
                                      ? "primary"
                                      : "outline"
                                }
                              >
                                {ACTION_LABEL[status] ?? STATUS_LABEL[status]}
                              </Button>
                            </form>
                          ))}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionPanel>

          {archived.length > 0 ? (
            <SectionPanel title="Archived">
              <ul className="divide-y divide-border">
                {archived.slice(0, 20).map((report) => (
                  <li
                    key={report.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-0 py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="font-medium text-ink">{report.title}</div>
                      <div className="text-xs text-ink-muted">
                        {report.clientDisplayName ?? "Linked client"} · source{" "}
                        {report.sourceLabel}
                      </div>
                    </div>
                    <span className="text-xs uppercase tracking-wide text-ink-muted">
                      archived
                    </span>
                  </li>
                ))}
              </ul>
            </SectionPanel>
          ) : null}
        </>
      )}
    </div>
  );
}
