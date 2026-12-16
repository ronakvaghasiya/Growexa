import type { Metadata } from "next";
import Link from "next/link";
import {
  getHelpArticle,
  searchHelpArticles,
  templatesForOrg,
  type HelpArticle,
} from "@growexa/adoption";
import { Badge, Button, EmptyState, Input } from "@growexa/ui";
import { PageHeader } from "@/components/crm/page-header";
import { askHelpAssistantAction } from "@/lib/adoption/actions";
import { listProductUpdates } from "@/lib/adoption/data";
import { isOpenAiConfigured } from "@/lib/ai/openai";
import { isN8nConfigured } from "@/lib/crm/automation";
import { FEATURE_FLAGS } from "@/lib/feature-flags";
import { listMySupportTickets, listTicketMessages } from "@/lib/support/data";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { HelpAssistantForm } from "@/components/adoption/help-assistant-form";
import { FeedbackForm } from "@/components/adoption/feedback-form";
import { SupportTicketForm } from "@/components/adoption/support-ticket-form";

export const metadata: Metadata = { title: "Help Centre" };

const TABS = ["docs", "tutorials", "updates", "templates", "assistant", "feedback", "support"] as const;
type Tab = (typeof TABS)[number];

function parseTab(raw: string | undefined): Tab {
  if (raw && (TABS as readonly string[]).includes(raw)) return raw as Tab;
  return "docs";
}

export default async function HelpCentrePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/help");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const tab = parseTab(typeof params.tab === "string" ? params.tab : undefined);
  const articleId = typeof params.article === "string" ? params.article : null;
  const orgType = workspace.active.organization.orgType;

  const hits = searchHelpArticles(q, {
    role: orgType,
    limit: 30,
  });
  const article = articleId ? getHelpArticle(articleId) : null;
  const updates = await listProductUpdates(12);
  const templates = templatesForOrg(orgType, {
    n8nConfigured: isN8nConfigured(),
    openaiConfigured: isOpenAiConfigured(),
    marketplaceLive: FEATURE_FLAGS.marketplaceLive || FEATURE_FLAGS.campaignsLive,
  });
  const openaiReady = isOpenAiConfigured();
  const supportReady = dashboardSupabaseReady();
  const tickets = supportReady
    ? await listMySupportTickets(workspace.active.organizationId)
    : [];
  const selectedTicketId =
    typeof params.ticket === "string" ? params.ticket : tickets[0]?.id ?? null;
  const selectedMessages =
    selectedTicketId && supportReady ? await listTicketMessages(selectedTicketId) : [];
  const formSubmitted = params.submitted === "1" || params.submitted === "true";
  const formError = typeof params.error === "string" ? params.error : null;
  const ticketSubmitted = tab === "support" && formSubmitted;
  const ticketError = tab === "support" ? formError : null;
  const feedbackSubmitted = tab === "feedback" && formSubmitted;
  const feedbackError = tab === "feedback" ? formError : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Help Centre"
        description="Searchable docs, tutorials, What’s New, and workspace support tickets — no invented metrics."
      />

      <form method="get" className="flex flex-wrap gap-2" role="search">
        <input type="hidden" name="tab" value={tab === "docs" ? "docs" : tab} />
        <label className="sr-only" htmlFor="help-q">
          Search help
        </label>
        <Input
          id="help-q"
          name="q"
          defaultValue={q}
          placeholder="Search documentation…"
          className="max-w-md"
        />
        <Button type="submit" variant="outline" size="sm">
          Search
        </Button>
      </form>

      <nav aria-label="Help sections" className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/app/help?tab=${t}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={
              tab === t
                ? "rounded-md bg-bg-elevated px-3 py-1.5 text-sm font-medium text-ink"
                : "rounded-md px-3 py-1.5 text-sm text-ink-muted hover:text-ink"
            }
            aria-current={tab === t ? "page" : undefined}
          >
            {tabLabel(t)}
          </Link>
        ))}
      </nav>

      {tab === "docs" ? (
        <DocsPanel hits={hits} article={article} query={q} />
      ) : null}

      {tab === "tutorials" ? (
        <section className="space-y-3" aria-labelledby="tutorials-heading">
          <h2 id="tutorials-heading" className="font-display text-lg font-semibold">
            Interactive tutorials
          </h2>
          <ul className="space-y-3">
            <TutorialCard
              title="Quick tour"
              body="Spotlight walkthrough of permitted chrome. Use Next, Back, Skip, Resume, or Restart from Getting Started."
              href="/app?topic=tour"
            />
            <TutorialCard
              title="Create a lead"
              body="Add a real CRM lead — checklist completion uses the database row."
              href="/app/leads/new"
              gated={!FEATURE_FLAGS.leadCrmLive || (orgType !== "agency" && orgType !== "business")}
            />
            <TutorialCard
              title="Provider checklist"
              body="Review Live / Pending / Not live for Meta, Razorpay, and marketplace."
              href="/app/settings/integrations"
            />
            <TutorialCard
              title="AI Studio (creator)"
              body="Open studio tools. Generation stays Unavailable without an AI provider key."
              href="/app/creator/studio"
              gated={orgType !== "creator"}
            />
          </ul>
        </section>
      ) : null}

      {tab === "updates" ? (
        <section className="space-y-3" aria-labelledby="updates-heading">
          <h2 id="updates-heading" className="font-display text-lg font-semibold">
            What’s New
          </h2>
          {updates.length === 0 ? (
            <EmptyState
              title="No published updates"
              description="Product updates appear here when published. Nothing is fabricated."
            />
          ) : (
            <ul className="space-y-4">
              {updates.map((u) => (
                <li key={u.id} className="border-b border-border pb-4">
                  <h3 className="font-medium text-ink">{u.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{u.summary}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{u.body}</p>
                  {u.published_at ? (
                    <p className="mt-2 text-xs text-ink-muted">
                      {new Date(u.published_at).toLocaleDateString()}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "templates" ? (
        <section className="space-y-3" aria-labelledby="templates-heading">
          <h2 id="templates-heading" className="font-display text-lg font-semibold">
            Recommended templates
          </h2>
          <p className="text-sm text-ink-muted">
            Gated integrations are labeled — never shown as live without approval.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {templates.map((t) => (
              <li key={t.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-ink">{t.title}</h3>
                  {t.gateLabel ? <Badge variant="warning">{t.gateLabel}</Badge> : null}
                </div>
                <p className="mt-1 text-sm text-ink-muted">{t.description}</p>
                <Link href={t.href} className="mt-3 inline-block text-sm font-medium text-brand">
                  Open
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "assistant" ? (
        <section className="space-y-3" aria-labelledby="assistant-heading">
          <h2 id="assistant-heading" className="font-display text-lg font-semibold">
            Docs-based assistant
          </h2>
          {!openaiReady ? (
            <p className="rounded-md border border-border bg-bg-muted/50 px-3 py-2 text-sm text-ink-muted">
              AI help is Unavailable — the AI provider is not configured. Search the Help Centre for
              documentation-grounded answers.
            </p>
          ) : (
            <p className="text-sm text-ink-muted">
              Answers use Help Centre articles only. The assistant will not invent features or
              approvals.
            </p>
          )}
          <HelpAssistantForm action={askHelpAssistantAction} />
        </section>
      ) : null}

      {tab === "feedback" ? (
        <section className="space-y-3" aria-labelledby="feedback-heading">
          <h2 id="feedback-heading" className="font-display text-lg font-semibold">
            Product feedback
          </h2>
          <p className="text-sm text-ink-muted">
            Stored with your consent choices. Quotes are not published as case studies without
            separate written consent.
          </p>
          <FeedbackForm submitted={feedbackSubmitted} errorCode={feedbackError} />
        </section>
      ) : null}

      {tab === "support" ? (
        supportReady ? (
          <section className="space-y-6" aria-labelledby="support-heading">
            <div>
              <h2 id="support-heading" className="font-display text-lg font-semibold">
                Support tickets
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Submit a request for your workspace. Replies are customer-visible only — operators
                may keep internal notes private.
              </p>
            </div>
            <SupportTicketForm submitted={ticketSubmitted} errorCode={ticketError} />
            {tickets.length === 0 ? (
              <EmptyState
                title="No tickets yet"
                description="Your submitted requests will list here with status updates."
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
                <ul className="space-y-1 border-r border-border pr-3 text-sm">
                  {tickets.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/app/help?tab=support&ticket=${t.id}`}
                        className={
                          selectedTicketId === t.id
                            ? "block rounded-md bg-bg-elevated px-2 py-1.5 font-medium"
                            : "block rounded-md px-2 py-1.5 text-ink-muted hover:text-ink"
                        }
                      >
                        <span className="line-clamp-1">{t.subject}</span>
                        <span className="text-xs capitalize text-ink-muted">{t.status}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="space-y-3">
                  {selectedMessages.length === 0 ? (
                    <p className="text-sm text-ink-muted">Select a ticket to view the thread.</p>
                  ) : (
                    <ul className="space-y-3">
                      {selectedMessages.map((m) => (
                        <li key={m.id} className="rounded-md border border-border px-3 py-2 text-sm">
                          <p className="whitespace-pre-wrap text-ink">{m.body}</p>
                          <p className="mt-1 text-xs text-ink-muted">
                            {new Date(m.createdAt).toLocaleString()}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </section>
        ) : (
          <EmptyState
            title="Support tickets unavailable"
            description="Database is not configured in this environment. Use Feedback for product input, or contact Growexa through your pilot channel."
          />
        )
      ) : null}
    </div>
  );
}

function tabLabel(tab: Tab): string {
  switch (tab) {
    case "docs":
      return "Docs";
    case "tutorials":
      return "Tutorials";
    case "updates":
      return "What’s New";
    case "templates":
      return "Templates";
    case "assistant":
      return "AI help";
    case "feedback":
      return "Feedback";
    case "support":
      return "Support";
  }
}

function DocsPanel({
  hits,
  article,
  query,
}: {
  hits: HelpArticle[];
  article: HelpArticle | null | undefined;
  query: string;
}) {
  if (article) {
    return (
      <article className="space-y-3">
        <Link href="/app/help?tab=docs" className="text-sm text-brand">
          ← All articles
        </Link>
        <h2 className="font-display text-xl font-semibold">{article.title}</h2>
        <p className="text-sm text-ink-muted">{article.summary}</p>
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{article.body}</div>
      </article>
    );
  }

  if (hits.length === 0) {
    return (
      <EmptyState
        title="No matching articles"
        description={
          query
            ? `Nothing matched “${query}”. Try fewer words or open Tutorials.`
            : "Help articles will appear here."
        }
      />
    );
  }

  return (
    <ul className="space-y-3">
      {hits.map((h) => (
        <li key={h.id} className="border-b border-border pb-3">
          <Link
            href={`/app/help?tab=docs&article=${h.id}`}
            className="font-medium text-ink hover:text-brand"
          >
            {h.title}
          </Link>
          <p className="mt-1 text-sm text-ink-muted">{h.summary}</p>
        </li>
      ))}
    </ul>
  );
}

function TutorialCard({
  title,
  body,
  href,
  gated,
}: {
  title: string;
  body: string;
  href: string;
  gated?: boolean;
}) {
  return (
    <li className="rounded-lg border border-border p-4">
      <div className="flex items-center gap-2">
        <h3 className="font-medium">{title}</h3>
        {gated ? <Badge variant="warning">Unavailable for this role</Badge> : null}
      </div>
      <p className="mt-1 text-sm text-ink-muted">{body}</p>
      {!gated ? (
        <Link href={href} className="mt-2 inline-block text-sm font-medium text-brand">
          Open
        </Link>
      ) : null}
    </li>
  );
}
