import type { Metadata } from "next";
import { Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyApprovals, loadAgencyClientLinks } from "@/lib/agency/data";
import {
  createApprovalRequestAction,
  decideApprovalAction,
} from "@/lib/agency/approval-actions";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Client approvals" };

export default async function AgencyApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/agency/approvals");
  const live = isFeatureEnabled("agencyClientsLive");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const created = params.created === "1" || params.created === "true";
  const decided = params.decided === "1" || params.decided === "true";

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Approvals"
          description="Authorized client reviewers only. Decisions are versioned and audited."
        />
        <GatedPanel
          title="Approvals unavailable"
          description="Client approval workflow stays unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  const [{ available: linksAvailable, links }, { available, approvals }] =
    await Promise.all([
      loadAgencyClientLinks(workspace.active.organizationId),
      loadAgencyApprovals(workspace.active.organizationId),
    ]);

  const canWrite =
    workspace.active.organization.orgType === "agency" &&
    (workspace.active.role === "owner" || workspace.active.role === "admin");

  const pending = approvals.filter((a) => a.status === "pending");
  const decidedRows = approvals.filter((a) => a.status !== "pending");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approvals"
        description="Request client review on linked assets. Decisions are versioned and audited."
      />

      <ErrorBanner code={error} />
      {created ? (
        <p className="text-sm text-success" role="status">
          Approval request created and pending review.
        </p>
      ) : null}
      {decided ? (
        <p className="text-sm text-success" role="status">
          Decision recorded. The request is no longer pending.
        </p>
      ) : null}

      {!available || !linksAvailable ? (
        <EmptyState
          title="Approvals unavailable"
          description="Unavailable without a configured database — no fabricated approval queues."
        />
      ) : (
        <>
          {canWrite ? (
            <SectionPanel title="Request approval">
              {links.length === 0 ? (
                <EmptyState
                  title="No linked clients"
                  description="Link a client workspace first, then submit assets for review."
                />
              ) : (
                <form action={createApprovalRequestAction} className="grid max-w-xl gap-3">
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
                      placeholder="Creative review — Q1 campaign"
                    />
                  </label>
                  <label className="grid gap-1 text-sm" htmlFor="asset_ref">
                    <span className="font-medium">Asset reference (optional)</span>
                    <Input
                      id="asset_ref"
                      name="asset_ref"
                      maxLength={500}
                      placeholder="storage path or external URL"
                    />
                  </label>
                  <div>
                    <Button type="submit" size="sm">
                      Create request
                    </Button>
                  </div>
                </form>
              )}
            </SectionPanel>
          ) : null}

          <SectionPanel title="Pending">
            {pending.length === 0 ? (
              <EmptyState
                title="No pending approvals"
                description="Requests appear when you submit assets for a linked client."
              />
            ) : (
              <ul className="divide-y divide-border">
                {pending.map((req) => (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-3 px-0 py-3 text-sm first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="font-medium text-ink">{req.title}</div>
                      <div className="text-xs text-ink-muted">
                        {req.clientDisplayName ?? "Linked client"} · v{req.version}
                        {req.assetRef ? ` · ${req.assetRef}` : ""}
                      </div>
                    </div>
                    {canWrite ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <form action={decideApprovalAction}>
                          <input type="hidden" name="request_id" value={req.id} />
                          <input type="hidden" name="decision" value="approved" />
                          <Button type="submit" size="sm">
                            Approve
                          </Button>
                        </form>
                        <form action={decideApprovalAction}>
                          <input type="hidden" name="request_id" value={req.id} />
                          <input type="hidden" name="decision" value="rejected" />
                          <Button type="submit" variant="outline" size="sm">
                            Deny
                          </Button>
                        </form>
                        <form action={decideApprovalAction}>
                          <input type="hidden" name="request_id" value={req.id} />
                          <input type="hidden" name="decision" value="canceled" />
                          <Button type="submit" variant="ghost" size="sm">
                            Cancel
                          </Button>
                        </form>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </SectionPanel>

          {decidedRows.length > 0 ? (
            <SectionPanel title="Recent decisions">
              <ul className="divide-y divide-border">
                {decidedRows.slice(0, 20).map((req) => (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-0 py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="font-medium text-ink">{req.title}</div>
                      <div className="text-xs text-ink-muted">
                        {req.clientDisplayName ?? "Linked client"} · v{req.version}
                      </div>
                    </div>
                    <span className="text-xs uppercase tracking-wide text-ink-muted">
                      {req.status}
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
