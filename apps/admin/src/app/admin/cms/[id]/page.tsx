import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Input } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { adminSetCmsStatusAction, adminUpsertCmsAction } from "@/lib/cms-actions";
import { getCmsDocument } from "@/lib/cms-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminCmsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession("admin:cms:publish");
  const { id } = await params;
  const { document, versions } = await getCmsDocument(id);
  if (!document) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin/cms" className="text-sm text-brand underline-offset-2 hover:underline">
        ← CMS
      </Link>
      <PageHeader
        title={document.title}
        description={`/${document.kind}/${document.slug} · v${document.version}`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip value={document.status} />
        {document.publishedAt ? (
          <span className="text-xs text-ink-muted">
            Published {new Date(document.publishedAt).toLocaleString()}
          </span>
        ) : null}
      </div>

      {document.status !== "archived" ? (
        <form action={adminUpsertCmsAction} className="max-w-2xl space-y-3 rounded-md border border-border p-4">
          <input type="hidden" name="id" value={document.id} />
          <label className="block text-sm">
            Kind
            <select
              name="kind"
              defaultValue={document.kind}
              className="ml-2 h-9 rounded-md border border-border bg-bg-elevated px-2 text-sm"
            >
              <option value="blog">Blog</option>
              <option value="page">Page</option>
              <option value="faq">FAQ</option>
            </select>
          </label>
          <Input name="slug" defaultValue={document.slug} aria-label="Slug" required />
          <Input name="title" defaultValue={document.title} aria-label="Title" required />
          <Input name="summary" defaultValue={document.summary} aria-label="Summary" />
          <textarea
            name="body"
            rows={10}
            defaultValue={document.body}
            aria-label="Body"
            className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
          />
          <Button type="submit" size="sm">
            Save draft revision
          </Button>
        </form>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {document.status !== "published" && document.status !== "archived" ? (
          <form action={adminSetCmsStatusAction}>
            <input type="hidden" name="id" value={document.id} />
            <input type="hidden" name="status" value="published" />
            <Button type="submit" size="sm">
              Publish
            </Button>
          </form>
        ) : null}
        {document.status === "published" ? (
          <form action={adminSetCmsStatusAction}>
            <input type="hidden" name="id" value={document.id} />
            <input type="hidden" name="status" value="draft" />
            <Button type="submit" size="sm" variant="outline">
              Unpublish to draft
            </Button>
          </form>
        ) : null}
        {document.status !== "archived" ? (
          <form action={adminSetCmsStatusAction}>
            <input type="hidden" name="id" value={document.id} />
            <input type="hidden" name="status" value="archived" />
            <Button type="submit" size="sm" variant="outline">
              Archive
            </Button>
          </form>
        ) : null}
      </div>

      <section className="space-y-3" aria-labelledby="versions-heading">
        <h2 id="versions-heading" className="font-display text-lg font-semibold">
          Version history
        </h2>
        <ul className="space-y-2 text-sm">
          {versions.map((v) => (
            <li key={v.id} className="rounded-md border border-border px-3 py-2">
              <span className="font-mono text-xs">v{v.version}</span>{" "}
              <StatusChip value={v.statusSnapshot} />{" "}
              <span className="text-ink-muted">{v.title}</span>{" "}
              <span className="text-xs text-ink-muted">
                {new Date(v.createdAt).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
