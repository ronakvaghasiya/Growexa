import type { Metadata } from "next";
import Link from "next/link";
import { Button, Input } from "@growexa/ui";
import { FilterField, FilterToolbar } from "@/components/crm/filter-toolbar";
import { selectControlClassName } from "@/components/crm/form-control";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { LEAD_STATUSES } from "@/lib/crm/lead-status";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Export leads" };

function downloadHref(opts: { q?: string; status?: string; source?: string }) {
  const params = new URLSearchParams();
  if (opts.q) params.set("q", opts.q);
  if (opts.status) params.set("status", opts.status);
  if (opts.source) params.set("source", opts.source);
  const qs = params.toString();
  return qs ? `/app/leads/export/download?${qs}` : "/app/leads/export/download";
}

export default async function ExportLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireDashboardWorkspace("/app/leads");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const status = typeof params.status === "string" ? params.status : undefined;
  const source = typeof params.source === "string" ? params.source : undefined;
  const error = typeof params.error === "string" ? params.error : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Export leads"
        description="Download a tenant-scoped CSV. Filters match the list view — no invented rows."
        actions={
          <Link href="/app/leads">
            <Button variant="outline" size="sm">
              Back to list
            </Button>
          </Link>
        }
      />
      <ErrorBanner code={error} />

      <SectionPanel title="Filters" description="Optional. Leave blank to export up to 5,000 newest leads.">
        <FilterToolbar ariaLabel="Export filters" className="border-0 bg-transparent p-0">
          <FilterField label="Search">
            <Input name="q" defaultValue={q ?? ""} placeholder="Name, email, phone" aria-label="Search export" />
          </FilterField>
          <FilterField label="Stage" className="min-w-[8rem] flex-none">
            <select
              name="status"
              defaultValue={status ?? ""}
              className={selectControlClassName}
              aria-label="Export stage filter"
            >
              <option value="">All</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </FilterField>
          <FilterField label="Source" className="min-w-[8rem] flex-none">
            <Input name="source" defaultValue={source ?? ""} placeholder="Source" aria-label="Export source filter" />
          </FilterField>
          <Button type="submit" variant="secondary" size="sm" className="mb-0.5">
            Update filters
          </Button>
        </FilterToolbar>
      </SectionPanel>

      <SectionPanel>
        <div className="flex flex-wrap items-center gap-3">
          <a href={downloadHref({ q, status, source })}>
            <Button size="sm">Download CSV</Button>
          </a>
          <Link href="/app/leads/import">
            <Button variant="outline" size="sm">
              Import instead
            </Button>
          </Link>
        </div>
        <p className="text-xs text-ink-muted">
          Columns: full_name, email, phone, source, status, notes, next_action. Requires manage
          permission.
        </p>
      </SectionPanel>
    </div>
  );
}
