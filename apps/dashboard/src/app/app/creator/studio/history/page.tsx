import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { GatedPanel } from "@/components/gated-panel";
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
    return (
      <div className="space-y-6">
        <PageHeader title="Generation history" description="Tenant-scoped AI Studio results." />
        <GatedPanel
          title="AI Studio unavailable"
          description="History stays unavailable until AI Studio is enabled for this environment."
        />
      </div>
    );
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
          description="Apply the AI Studio migration and configure the database to list generations."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No generations yet"
          description="Run a tool from the catalog. Successful outputs appear here for editing or deletion."
        />
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => (
            <li key={row.id}>
              <SectionPanel
                title={`${row.tool} · ${row.language} · ${row.status}`}
                description={`${new Date(row.created_at).toISOString()} · ${row.credit_cost} credit(s)${row.model ? ` · ${row.model}` : ""}`}
              >
                {row.prompt_summary ? (
                  <p className="text-sm text-ink-muted">Summary: {row.prompt_summary}</p>
                ) : null}
                <p className="text-sm">
                  <Link
                    href={`/app/creator/studio/${row.tool}`}
                    className="text-ink-muted hover:text-ink"
                  >
                    Open tool
                  </Link>
                </p>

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
              </SectionPanel>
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
