import type { Metadata } from "next";
import { Badge, Button, EmptyState, Stack } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { GatedPanel } from "@/components/gated-panel";
import { reviewSubmissionAction } from "@/lib/campaigns/approval-actions";
import { getCampaignGates } from "@/lib/campaigns";
import { fetchOrgPendingSubmissions } from "@/lib/campaigns/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Approvals" };

export default async function BrandApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/brand/approvals");
  const gates = getCampaignGates();
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const reviewed = params.reviewed === "1";
  const items = await fetchOrgPendingSubmissions({
    organizationId: workspace.active.organizationId,
  });

  return (
    <Stack className="gap-6">
      <PageHeader
        title="Approvals"
        description="Review deliverable submissions. Approve, request revision, or reject with a reason."
      />

      {!gates.deliverablesAllowed ? (
        <GatedPanel
          title="Approvals gated"
          description="Enable localCatalogWrites or GROWEXA_CAMPAIGN_DELIVERABLES_LIVE with campaignsLive."
          badge="Not live — pending provider approval"
        />
      ) : null}

      {reviewed ? (
        <p className="text-sm text-success" role="status">
          Submission review saved.
        </p>
      ) : null}
      <ErrorBanner code={error} />

      {items.length === 0 ? (
        <EmptyState
          title="No pending submissions"
          description="Honest empty — nothing awaiting brand review."
          action={
            <Badge variant="warning">{gates.deliverablesAllowed ? "Empty" : "Gated"}</Badge>
          }
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((s) => (
            <li key={s.id} className="grid gap-3 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="font-medium">
                    {s.deliverableTitle ?? s.deliverableId} · v{s.version}
                  </div>
                  <div className="text-sm text-ink-muted">
                    {s.campaignName ?? "Campaign"} · {s.status}
                    {s.contentUrl ? (
                      <>
                        {" "}
                        ·{" "}
                        <a
                          href={s.contentUrl}
                          className="text-teal underline-offset-2 hover:underline"
                          rel="noreferrer"
                          target="_blank"
                        >
                          content
                        </a>
                      </>
                    ) : null}
                  </div>
                  {s.notes ? <p className="mt-1 text-sm">{s.notes}</p> : null}
                </div>
                <Badge variant="muted">{s.status}</Badge>
              </div>
              {gates.deliverablesAllowed ? (
                <div className="flex flex-wrap gap-2">
                  <form action={reviewSubmissionAction}>
                    <input type="hidden" name="submissionId" value={s.id} />
                    <input type="hidden" name="toStatus" value="under_review" />
                    <Button type="submit" size="sm" variant="secondary">
                      Mark in review
                    </Button>
                  </form>
                  <form action={reviewSubmissionAction}>
                    <input type="hidden" name="submissionId" value={s.id} />
                    <input type="hidden" name="toStatus" value="approved" />
                    <Button type="submit" size="sm">
                      Approve
                    </Button>
                  </form>
                  <form action={reviewSubmissionAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="submissionId" value={s.id} />
                    <input type="hidden" name="toStatus" value="revision_requested" />
                    <input
                      name="reason"
                      required
                      maxLength={2000}
                      placeholder="Revision notes"
                      className="rounded-md border border-border bg-bg-elevated px-2 py-1 text-sm"
                      aria-label="Revision reason"
                    />
                    <Button type="submit" size="sm" variant="secondary">
                      Request revision
                    </Button>
                  </form>
                  <form action={reviewSubmissionAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="submissionId" value={s.id} />
                    <input type="hidden" name="toStatus" value="rejected" />
                    <input
                      name="reason"
                      required
                      maxLength={2000}
                      placeholder="Rejection reason"
                      className="rounded-md border border-border bg-bg-elevated px-2 py-1 text-sm"
                      aria-label="Rejection reason"
                    />
                    <Button type="submit" size="sm" variant="secondary">
                      Reject
                    </Button>
                  </form>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
