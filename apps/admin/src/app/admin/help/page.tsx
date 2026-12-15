import Link from "next/link";
import { searchHelpArticles } from "@growexa/adoption";
import { PageHeader, GatedPanel } from "@/components/gated-panel";
import { requireAdminSession } from "@/lib/session";
import { adminSupabaseReady } from "@/lib/supabase";

export default async function AdminHelpPage() {
  await requireAdminSession("admin:access");
  const articles = searchHelpArticles("", { role: "platform_admin", limit: 12 });
  const dbReady = adminSupabaseReady();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Help"
        description="Operator documentation. Support tickets use the Support queue when the database is configured."
      />
      <ul className="space-y-2 text-sm">
        {articles.map((a) => (
          <li key={a.id} className="rounded-md border border-border px-3 py-2">
            <p className="font-medium">{a.title}</p>
            <p className="text-ink-muted">{a.summary}</p>
          </li>
        ))}
      </ul>
      {dbReady ? (
        <p className="text-sm text-ink-muted">
          Open the{" "}
          <Link href="/admin/support" className="text-brand underline-offset-2 hover:underline">
            Support queue
          </Link>{" "}
          to assign, reply, and add internal notes.
        </p>
      ) : (
        <GatedPanel
          title="Support database unavailable"
          description="Admin support queue requires a configured Supabase project."
          badge="Unavailable"
        />
      )}
    </div>
  );
}
