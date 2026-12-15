import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import {
  adminReviewMarketplaceVerificationAction,
  adminReviewRegionalVerificationAction,
} from "@/lib/verification-actions";
import { getVerificationRequest, type VerificationQueueKind } from "@/lib/verification-data";
import { requireAdminSession } from "@/lib/session";
import { isAdminFeatureEnabled } from "@/lib/feature-flags";

function parseKind(raw: string): VerificationQueueKind | null {
  if (raw === "marketplace" || raw === "regional") return raw;
  return null;
}

export default async function AdminVerificationDetailPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  await requireAdminSession("admin:verification:review");
  if (!isAdminFeatureEnabled("verificationQueueLive")) notFound();

  const { kind: kindRaw, id } = await params;
  const kind = parseKind(kindRaw);
  if (!kind) notFound();

  const row = await getVerificationRequest(kind, id);
  if (!row) notFound();

  const decided = row.status === "approved" || row.status === "rejected" || row.status === "revoked";
  const action =
    kind === "marketplace"
      ? adminReviewMarketplaceVerificationAction
      : adminReviewRegionalVerificationAction;

  return (
    <div className="space-y-6">
      <Link
        href="/admin/verification"
        className="text-sm text-brand underline-offset-2 hover:underline"
      >
        ← Verification queue
      </Link>
      <PageHeader
        title={`${kind === "marketplace" ? "Marketplace" : "Regional"} verification`}
        description={`Org ${row.organizationId} · submitted ${new Date(row.createdAt).toLocaleString()}`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip value={row.status} />
        {row.reviewedAt ? (
          <span className="text-xs text-ink-muted">
            Reviewed {new Date(row.reviewedAt).toLocaleString()}
          </span>
        ) : null}
      </div>

      <section className="space-y-2 text-sm">
        <p>
          <span className="font-medium">Evidence storage path</span>{" "}
          <span className="font-mono text-xs text-ink-muted">{row.evidencePath}</span>
        </p>
        <p className="text-ink-muted">
          Path only — binary evidence is not fetched here. No fake verification badges.
        </p>
        {row.rejectionReason ? (
          <p>
            <span className="font-medium">Rejection reason</span> {row.rejectionReason}
          </p>
        ) : null}
      </section>

      {decided ? (
        <p className="text-sm text-ink-muted">Decision already recorded — no further edits.</p>
      ) : (
        <section className="max-w-xl space-y-4" aria-labelledby="decide-heading">
          <h2 id="decide-heading" className="font-display text-lg font-semibold">
            Decide
          </h2>
          <form action={action} className="flex flex-wrap gap-2">
            <input type="hidden" name="request_id" value={row.id} />
            <input type="hidden" name="decision" value="in_review" />
            <Button type="submit" size="sm" variant="outline">
              Mark in review
            </Button>
          </form>
          <form action={action} className="flex flex-wrap gap-2">
            <input type="hidden" name="request_id" value={row.id} />
            <input type="hidden" name="decision" value="approved" />
            <Button type="submit" size="sm">
              Approve
            </Button>
          </form>
          <form action={action} className="space-y-3">
            <input type="hidden" name="request_id" value={row.id} />
            <input type="hidden" name="decision" value="rejected" />
            <label className="block text-sm font-medium" htmlFor="rejection_reason">
              Rejection reason (required)
            </label>
            <textarea
              id="rejection_reason"
              name="rejection_reason"
              required
              minLength={1}
              maxLength={1000}
              rows={3}
              className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
            />
            <Button type="submit" size="sm" variant="outline">
              Reject
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
