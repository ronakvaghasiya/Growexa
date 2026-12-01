import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Input } from "@growexa/ui";
import { LeadStatusChip } from "@/components/crm/lead-status-chip";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { isOpenAiConfigured } from "@/lib/crm/lead-ai";
import { isEmailProviderConfigured } from "@/lib/crm/lead-email";
import { LEAD_STATUSES, canTransitionLeadStatus } from "@/lib/crm/lead-status";
import {
  addLeadNoteAction,
  assignLeadAction,
  createFollowUpAction,
  overrideAiQualificationAction,
  qualifyLeadAction,
  rescoreLeadAction,
  sendLeadFollowUpEmailAction,
  updateLeadAction,
} from "@/lib/crm/leads-actions";
import { getLead, listLeadActivities, listOrgMembers } from "@/lib/crm/leads-data";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Lead detail" };

export default async function LeadDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const workspace = await requireDashboardWorkspace(`/app/leads/${id}`);
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const lead = await getLead(workspace.active.organizationId, id);
  if (!lead) notFound();

  const [{ rows: activities }, members] = await Promise.all([
    listLeadActivities(workspace.active.organizationId, id),
    listOrgMembers(workspace.active.organizationId),
  ]);

  const aiReady = isOpenAiConfigured();
  const emailReady = isEmailProviderConfigured();
  const allowedStatuses = LEAD_STATUSES.filter((s) => canTransitionLeadStatus(lead.status, s));

  return (
    <div className="space-y-8">
      <PageHeader
        title={lead.full_name || lead.email || "Lead"}
        description={`Source ${lead.source || "—"} · Created ${new Date(lead.created_at).toLocaleString()}`}
        actions={
          <Link href="/app/leads">
            <Button variant="outline" size="sm">
              Back to list
            </Button>
          </Link>
        }
      />
      <ErrorBanner code={error} />

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <form action={updateLeadAction} className="grid gap-3">
            <input type="hidden" name="lead_id" value={lead.id} />
            <div className="flex flex-wrap items-center gap-2">
              <LeadStatusChip status={lead.status} />
              {lead.score != null ? <Badge variant="muted">Score {lead.score}</Badge> : null}
            </div>
            <label className="grid gap-1 text-sm" htmlFor="full_name">
              <span className="font-medium">Full name</span>
              <Input id="full_name" name="full_name" defaultValue={lead.full_name ?? ""} maxLength={160} />
            </label>
            <label className="grid gap-1 text-sm" htmlFor="email">
              <span className="font-medium">Email</span>
              <Input id="email" name="email" type="email" defaultValue={lead.email ?? ""} maxLength={320} />
            </label>
            <label className="grid gap-1 text-sm" htmlFor="phone">
              <span className="font-medium">Phone</span>
              <Input id="phone" name="phone" defaultValue={lead.phone ?? ""} maxLength={40} />
            </label>
            <label className="grid gap-1 text-sm" htmlFor="source">
              <span className="font-medium">Source</span>
              <Input id="source" name="source" defaultValue={lead.source ?? ""} maxLength={80} />
            </label>
            <label className="grid gap-1 text-sm" htmlFor="status">
              <span className="font-medium">Stage</span>
              <select
                id="status"
                name="status"
                defaultValue={lead.status}
                className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
              >
                {allowedStatuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm" htmlFor="next_action">
              <span className="font-medium">Next action</span>
              <Input id="next_action" name="next_action" defaultValue={lead.next_action ?? ""} maxLength={240} />
            </label>
            <label className="grid gap-1 text-sm" htmlFor="next_action_due_at">
              <span className="font-medium">Due date</span>
              <Input
                id="next_action_due_at"
                name="next_action_due_at"
                type="datetime-local"
                defaultValue={
                  lead.next_action_due_at
                    ? new Date(lead.next_action_due_at).toISOString().slice(0, 16)
                    : ""
                }
              />
            </label>
            <label className="grid gap-1 text-sm" htmlFor="notes">
              <span className="font-medium">Notes</span>
              <textarea
                id="notes"
                name="notes"
                rows={4}
                maxLength={4000}
                defaultValue={lead.notes ?? ""}
                className="rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="consent"
                defaultChecked={Boolean(lead.consent_at)}
              />
              Consent recorded
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="email_suppressed"
                defaultChecked={lead.email_suppressed}
              />
              Suppress follow-up email
            </label>
            <Button type="submit">Save</Button>
          </form>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Add note</h2>
            <form action={addLeadNoteAction} className="grid gap-2">
              <input type="hidden" name="lead_id" value={lead.id} />
              <textarea
                name="body"
                required
                maxLength={4000}
                rows={3}
                className="rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
                placeholder="Authorized note (append-only)"
                aria-label="Note body"
              />
              <Button type="submit" variant="secondary" size="sm">
                Add note
              </Button>
            </form>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Activity</h2>
            {activities.length === 0 ? (
              <p className="text-sm text-ink-muted">No activity yet.</p>
            ) : (
              <ol className="space-y-3 border-l border-border pl-4">
                {activities.map((a) => (
                  <li key={a.id} className="text-sm">
                    <div className="font-medium text-ink">{a.event_type}</div>
                    {a.body ? <p className="text-ink-muted">{a.body}</p> : null}
                    <time className="text-xs text-ink-muted" dateTime={a.created_at}>
                      {new Date(a.created_at).toLocaleString()}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="space-y-3 border-b border-border pb-6">
            <h2 className="font-display text-lg font-semibold">Assignment</h2>
            <form action={assignLeadAction} className="grid gap-2">
              <input type="hidden" name="lead_id" value={lead.id} />
              <select
                name="owner_user_id"
                defaultValue={lead.owner_user_id ?? ""}
                className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
                aria-label="Assign owner"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.displayName || m.userId.slice(0, 8)} ({m.role})
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm">
                Assign
              </Button>
            </form>
          </section>

          <section className="space-y-3 border-b border-border pb-6">
            <h2 className="font-display text-lg font-semibold">Follow-up</h2>
            <form action={createFollowUpAction} className="grid gap-2">
              <input type="hidden" name="lead_id" value={lead.id} />
              <Input name="title" required maxLength={200} placeholder="Title" aria-label="Follow-up title" />
              <Input name="due_at" type="datetime-local" required aria-label="Follow-up due" />
              <Button type="submit" size="sm" variant="secondary">
                Schedule
              </Button>
            </form>
          </section>

          <section className="space-y-3 border-b border-border pb-6">
            <h2 className="font-display text-lg font-semibold">Scoring</h2>
            <p className="text-sm text-ink-muted">
              Deterministic rubric only.{" "}
              {lead.score == null ? "Not scored yet." : `Current score ${lead.score}/100.`}
            </p>
            <form action={rescoreLeadAction}>
              <input type="hidden" name="lead_id" value={lead.id} />
              <Button type="submit" size="sm" variant="outline">
                Recalculate score
              </Button>
            </form>
          </section>

          <section className="space-y-3 border-b border-border pb-6">
            <h2 className="font-display text-lg font-semibold">AI qualification</h2>
            {!aiReady ? (
              <p className="text-sm text-ink-muted">
                Gated — set <code className="font-mono text-xs">OPENAI_API_KEY</code> to enable. No
                fake intents shown.
              </p>
            ) : (
              <form action={qualifyLeadAction}>
                <input type="hidden" name="lead_id" value={lead.id} />
                <Button type="submit" size="sm">
                  Run qualification
                </Button>
              </form>
            )}
            {lead.ai_qualification ? (
              <div className="rounded-md bg-bg-muted p-3 text-sm">
                <div>
                  Intent:{" "}
                  <strong>{String((lead.ai_qualification as { intent?: string }).intent ?? "—")}</strong>
                </div>
                <p className="mt-1 text-ink-muted">
                  {String((lead.ai_qualification as { rationale?: string }).rationale ?? "")}
                </p>
              </div>
            ) : null}
            <form action={overrideAiQualificationAction} className="grid gap-2">
              <input type="hidden" name="lead_id" value={lead.id} />
              <select
                name="override"
                defaultValue={lead.ai_qualification_override ?? ""}
                className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
                aria-label="Human AI override"
              >
                <option value="">No override</option>
                <option value="high">high</option>
                <option value="medium">medium</option>
                <option value="low">low</option>
                <option value="unknown">unknown</option>
              </select>
              <Button type="submit" size="sm" variant="outline">
                Save override
              </Button>
            </form>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold">Follow-up email</h2>
            {!emailReady ? (
              <p className="text-sm text-ink-muted">
                Gated — set <code className="font-mono text-xs">RESEND_API_KEY</code>. Consent and
                suppression still enforced when enabled.
              </p>
            ) : (
              <form action={sendLeadFollowUpEmailAction} className="grid gap-2">
                <input type="hidden" name="lead_id" value={lead.id} />
                <select
                  name="template_key"
                  className="h-10 rounded-md border border-border bg-bg-elevated px-3 text-sm"
                  defaultValue="reminder"
                >
                  <option value="reminder">Reminder</option>
                  <option value="intro">Intro</option>
                </select>
                <Button type="submit" size="sm">
                  Send email
                </Button>
              </form>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
