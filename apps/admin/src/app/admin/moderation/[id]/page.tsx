import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { adminModerateReviewAction } from "@/lib/moderation-actions";
import { getModerationReview } from "@/lib/moderation-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminModerationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession("admin:creators:moderate");
  const { id } = await params;
  const review = await getModerationReview(id);
  if (!review) notFound();

  const moderatable = review.status === "pending" || review.status === "reported";

  return (
    <div className="space-y-6">
      <Link
        href="/admin/moderation"
        className="text-sm text-brand underline-offset-2 hover:underline"
      >
        ← Moderation queue
      </Link>
      <PageHeader
        title="Review moderation"
        description={`Org ${review.organizationId} · created ${new Date(review.createdAt).toLocaleString()}`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip value={review.status} />
        <span className="text-sm">Rating {review.rating}/5</span>
      </div>

      <section className="space-y-2 text-sm">
        <p className="whitespace-pre-wrap">{review.body?.trim() || "No body."}</p>
        {review.abuseReportReason ? (
          <p className="text-ink-muted">Abuse report: {review.abuseReportReason}</p>
        ) : null}
        <p className="font-mono text-xs text-ink-muted">
          Profile {review.profileId.slice(0, 8)}… · Campaign {review.campaignId.slice(0, 8)}…
        </p>
      </section>

      {moderatable ? (
        <section className="max-w-xl space-y-4" aria-labelledby="mod-heading">
          <h2 id="mod-heading" className="font-display text-lg font-semibold">
            Moderate
          </h2>
          <form action={adminModerateReviewAction} className="flex flex-wrap gap-2">
            <input type="hidden" name="review_id" value={review.id} />
            <input type="hidden" name="decision" value="published" />
            <Button type="submit" size="sm">
              Publish
            </Button>
          </form>
          <form action={adminModerateReviewAction} className="space-y-3">
            <input type="hidden" name="review_id" value={review.id} />
            <input type="hidden" name="decision" value="rejected" />
            <label className="block text-sm font-medium" htmlFor="note">
              Moderator note (optional)
            </label>
            <textarea
              id="note"
              name="note"
              maxLength={1000}
              rows={3}
              className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
            />
            <Button type="submit" size="sm" variant="outline">
              Reject
            </Button>
          </form>
        </section>
      ) : (
        <p className="text-sm text-ink-muted">
          Already moderated
          {review.moderatedAt ? ` · ${new Date(review.moderatedAt).toLocaleString()}` : ""}.
        </p>
      )}
    </div>
  );
}
