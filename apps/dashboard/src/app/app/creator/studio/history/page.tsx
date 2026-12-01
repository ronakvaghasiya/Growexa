import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";
import { StudioShell } from "@/components/studio/studio-chrome";
import { isFeatureEnabled } from "@/lib/feature-flags";
import {
  deleteGenerationAction,
  updateGenerationOutputAction,
} from "@/lib/studio/studio-actions";
import {
  getCreditSnapshot,
  listGenerations,
  studioHistoryPageSize,
  studioRetentionDays,
} from "@/lib/studio/studio-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "AI Studio history" };

export default async function StudioHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/creator/studio/history");
  if (!isFeatureEnabled("aiStudioLive")) {
    return <EmptyState title="AI Studio gated" description="History unavailable while feature flag is off." />;
  }

  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;
  const snapshot = await getCreditSnapshot(workspace.active.organizationId);
  const { rows, total, available } = await listGenerations({
    organizationId: workspace.active.organizationId,
    page,
  });
  const pageSize = studioHistoryPageSize();
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <StudioShell
      title="Generation history"
      description={`Tenant-scoped results. Soft-delete supported. Retention ${studioRetentionDays()} days. Prompt text is summarized/redacted — no unnecessary PII storage.`}
      snapshot={snapshot}
      current="history"
      error={error}
    >
      {!available ? (
        <EmptyState
          title="History backend unavailable"
          description="Apply the AI Studio migration and configure Supabase to list generations."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No generations yet"
          description="Run a tool from the catalog. Successful outputs appear here for editing or deletion."
        />
      ) : (
        <ul className="space-y-6">
          {rows.map((row) => (
            <li key={row.id} className="space-y-3 border-b border-border pb-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-medium text-ink">
                    {row.tool} · {row.language} · {row.status}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {new Date(row.created_at).toISOString()} · {row.credit_cost} credit(s)
                    {row.model ? ` · ${row.model}` : ""}
                  </p>
                  {row.prompt_summary ? (
                    <p className="mt-1 text-sm text-ink-muted">Summary: {row.prompt_summary}</p>
                  ) : null}
                </div>
                <Link href={`/app/creator/studio/${row.tool}`} className="text-sm text-ink-muted hover:text-ink">
                  Open tool
                </Link>
              </div>

              <form action={updateGenerationOutputAction} className="grid gap-2">
                <input type="hidden" name="generation_id" value={row.id} />
                <label className="grid gap-1 text-sm">
                  <span className="text-ink-muted">Editable output JSON</span>
                  <textarea
                    name="output_json"
                    defaultValue={JSON.stringify(row.output_json ?? {}, null, 2)}
                    rows={8}
                    aria-label={`Edit output for ${row.id}`}
                    className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 font-mono text-xs text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm">
                    Save edits
                  </Button>
                </div>
              </form>

              <form action={deleteGenerationAction}>
                <input type="hidden" name="generation_id" value={row.id} />
                <Button type="submit" size="sm" variant="outline">
                  Delete
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {available && pages > 1 ? (
        <div className="flex items-center gap-3 text-sm">
          {page > 1 ? (
            <Link href={`/app/creator/studio/history?page=${page - 1}`}>Previous</Link>
          ) : null}
          <span className="text-ink-muted">
            Page {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={`/app/creator/studio/history?page=${page + 1}`}>Next</Link>
          ) : null}
        </div>
      ) : null}
    </StudioShell>
  );
}
