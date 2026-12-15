import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import {
  adminAssignSupportAction,
  adminReplySupportAction,
  adminSetSupportStatusAction,
} from "@/lib/support-actions";
import { getSupportTicket } from "@/lib/support-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminSupportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession("admin:support:write");
  const { id } = await params;
  const { ticket, messages } = await getSupportTicket(id);
  if (!ticket) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/support" className="text-sm text-brand underline-offset-2 hover:underline">
          ← Support queue
        </Link>
      </div>
      <PageHeader
        title={ticket.subject}
        description={`Org ${ticket.organizationId} · created ${new Date(ticket.createdAt).toLocaleString()}`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip value={ticket.status} />
        <Badge variant="muted" className="capitalize">
          {ticket.priority}
        </Badge>
        {ticket.assignedTo ? (
          <span className="font-mono text-xs text-ink-muted">Assignee {ticket.assignedTo.slice(0, 8)}…</span>
        ) : (
          <span className="text-xs text-ink-muted">Unassigned</span>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <form action={adminSetSupportStatusAction} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="ticket_id" value={ticket.id} />
          <label className="text-sm">
            Status
            <select
              name="status"
              defaultValue={ticket.status}
              className="ml-2 h-9 rounded-md border border-border bg-bg-elevated px-2 text-sm"
            >
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <Button type="submit" size="sm" variant="outline">
            Update status
          </Button>
        </form>
        <form action={adminAssignSupportAction}>
          <input type="hidden" name="ticket_id" value={ticket.id} />
          <input type="hidden" name="assignee" value="me" />
          <Button type="submit" size="sm" variant="outline">
            Assign to me
          </Button>
        </form>
      </div>

      <section className="space-y-3" aria-labelledby="thread-heading">
        <h2 id="thread-heading" className="font-display text-lg font-semibold">
          Thread
        </h2>
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className="rounded-md border border-border px-3 py-2 text-sm">
              <div className="mb-1 flex flex-wrap gap-2 text-xs text-ink-muted">
                <span>{new Date(m.createdAt).toLocaleString()}</span>
                <Badge variant={m.visibility === "internal" ? "warning" : "muted"}>
                  {m.visibility === "internal" ? "Internal note" : "Customer-visible"}
                </Badge>
              </div>
              <p className="whitespace-pre-wrap text-ink">{m.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="max-w-xl space-y-3" aria-labelledby="reply-heading">
        <h2 id="reply-heading" className="font-display text-lg font-semibold">
          Reply
        </h2>
        <form action={adminReplySupportAction} className="space-y-3">
          <input type="hidden" name="ticket_id" value={ticket.id} />
          <label className="block text-sm font-medium" htmlFor="reply-visibility">
            Visibility
          </label>
          <select
            id="reply-visibility"
            name="visibility"
            defaultValue="customer"
            className="flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm"
          >
            <option value="customer">Customer-visible reply</option>
            <option value="internal">Internal note (hidden from customer)</option>
          </select>
          <label className="block text-sm font-medium" htmlFor="reply-body">
            Message
          </label>
          <textarea
            id="reply-body"
            name="body"
            required
            maxLength={8000}
            rows={5}
            className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm"
          />
          <Button type="submit" size="sm">
            Send
          </Button>
        </form>
      </section>
    </div>
  );
}
