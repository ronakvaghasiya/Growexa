import { searchHelpArticles } from "@growexa/adoption";
import { EmptyState } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { requireAdminSession } from "@/lib/session";

export default async function AdminHelpPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession("admin:access");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const hits = searchHelpArticles(q || "admin", { role: "platform_admin", limit: 20 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Help"
        description="Operator documentation. Support ticket queue remains Unavailable until provisioned."
      />

      <form method="get" className="flex gap-2" role="search">
        <label className="sr-only" htmlFor="admin-help-q">
          Search
        </label>
        <input
          id="admin-help-q"
          name="q"
          defaultValue={q}
          placeholder="Search admin docs…"
          className="h-10 max-w-md flex-1 rounded-md border border-border bg-bg-elevated px-3 text-sm"
        />
        <button
          type="submit"
          className="rounded-md border border-border px-3 text-sm font-medium hover:bg-bg-elevated"
        >
          Search
        </button>
      </form>

      {hits.length === 0 ? (
        <EmptyState title="No articles" description="Try another search term." />
      ) : (
        <ul className="space-y-3">
          {hits.map((h) => (
            <li key={h.id} className="border-b border-border pb-3">
              <h2 className="font-medium text-ink">{h.title}</h2>
              <p className="mt-1 text-sm text-ink-muted">{h.summary}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{h.body}</p>
            </li>
          ))}
        </ul>
      )}

      <EmptyState
        title="Support tickets unavailable"
        description="Admin support queue has no support_tickets schema. Do not invent a live helpdesk from CMS placeholders."
      />
    </div>
  );
}
