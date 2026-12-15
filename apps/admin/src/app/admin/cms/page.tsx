import Link from "next/link";
import { Button, Input } from "@growexa/ui";
import { DataTable, Pagination } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader, GatedPanel } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { adminUpsertCmsAction } from "@/lib/cms-actions";
import { listCmsDocuments } from "@/lib/cms-data";
import { ADMIN_FEATURE_FLAGS } from "@/lib/feature-flags";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

const PAGE_SIZE = 20;

export default async function AdminCmsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:cms:read");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const status = typeof params.status === "string" ? params.status : "all";
  const kind = typeof params.kind === "string" ? params.kind : "all";
  const page = Number(typeof params.page === "string" ? params.page : "1") || 1;

  if (!ADMIN_FEATURE_FLAGS.cmsLive) {
    return (
      <div className="space-y-6">
        <PageHeader title="CMS" description="Content management for the public website." />
        <GatedPanel
          title="CMS unavailable — no live content"
          description="There is no CMS content schema or publish workflow yet."
          badge="Unavailable"
        />
      </div>
    );
  }

  if (!adminSupabaseReady()) {
    return (
      <div className="space-y-6">
        <PageHeader title="CMS" description="Draft / publish workflow for blog, pages, and FAQs." />
        <p className="text-sm text-ink-muted">Database unconfigured — cannot load documents.</p>
      </div>
    );
  }

  const { rows, total } = await listCmsDocuments({ q, status, kind, page, pageSize: PAGE_SIZE });

  return (
    <div className="space-y-8">
      <PageHeader
        title="CMS"
        description="Draft and publish plain-text documents. Public surfaces only show published entries — no fabricated posts."
      />

      <section className="max-w-2xl space-y-3" aria-labelledby="cms-create-heading">
        <h2 id="cms-create-heading" className="font-display text-lg font-semibold">
          New draft
        </h2>
        <form action={adminUpsertCmsAction} className="space-y-3 rounded-md border border-border p-4">
          <div className="flex flex-wrap gap-3">
            <label className="text-sm">
              Kind
              <select
                name="kind"
                defaultValue="blog"
                className="ml-2 h-9 rounded-md border border-border bg-bg-elevated px-2 text-sm"
                required
              >
                <option value="blog">Blog</option>
                <option value="page">Page</option>
                <option value="faq">FAQ</option>
              </select>
            </label>
          </div>
          <Input name="slug" placeholder="slug-like-this" aria-label="Slug" required />
          <Input name="title" placeholder="Title" aria-label="Title" required />
          <Input name="summary" placeholder="Summary (optional)" aria-label="Summary" />
          <textarea
            name="body"
            rows={6}
            placeholder="Body (plain text; HTML stripped)"
            aria-label="Body"
            className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
          />
          <Button type="submit" size="sm">
            Create draft
          </Button>
        </form>
      </section>

      <FilterBar submitLabel="Filter" ariaLabel="Filter CMS documents" clearHref="/admin/cms">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search title or slug"
          aria-label="Search"
          className="min-w-[14rem] flex-1"
        />
        <select
          name="kind"
          defaultValue={kind}
          aria-label="Kind"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="all">All kinds</option>
          <option value="blog">Blog</option>
          <option value="page">Page</option>
          <option value="faq">FAQ</option>
        </select>
        <select
          name="status"
          defaultValue={status}
          aria-label="Status"
          className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </FilterBar>

      <DataTable
        columns={[
          { key: "title", label: "Title" },
          { key: "kind", label: "Kind" },
          { key: "status", label: "Status" },
          { key: "version", label: "Ver" },
          { key: "updated", label: "Updated" },
          { key: "actions", label: "" },
        ]}
        rows={rows.map((row) => ({
          title: (
            <div>
              <p className="font-medium">{row.title}</p>
              <p className="font-mono text-xs text-ink-muted">{row.slug}</p>
            </div>
          ),
          kind: <span className="capitalize">{row.kind}</span>,
          status: <StatusChip value={row.status} />,
          version: row.version,
          updated: new Date(row.updatedAt).toLocaleString(),
          actions: (
            <Link className="underline-offset-2 hover:underline" href={`/admin/cms/${row.id}`}>
              Open
            </Link>
          ),
        }))}
        empty="No CMS documents yet."
      />
      <Pagination
        page={page}
        total={total}
        pageSize={PAGE_SIZE}
        basePath="/admin/cms"
        query={{ q, status, kind }}
      />
    </div>
  );
}
