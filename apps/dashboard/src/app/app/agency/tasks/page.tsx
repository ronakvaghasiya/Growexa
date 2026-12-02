import type { Metadata } from "next";
import { Button, EmptyState, Input } from "@growexa/ui";
import { ErrorBanner, PageHeader } from "@/components/crm/page-header";
import { SectionPanel } from "@/components/crm/section-panel";
import { requireDashboardWorkspace } from "@/lib/workspace";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { loadAgencyClientLinks, loadAgencyTasks } from "@/lib/agency/data";
import { createTaskAction, updateTaskStatusAction } from "@/lib/agency/task-actions";
import { allowedTaskTransitions } from "@/lib/agency/tasks";
import type { AgencyTaskStatus } from "@/lib/agency/types";
import { GatedPanel } from "@/components/gated-panel";

export const metadata: Metadata = { title: "Agency tasks" };

const STATUS_LABEL: Record<AgencyTaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  blocked: "Blocked",
  done: "Done",
  canceled: "Canceled",
};

const ACTION_LABEL: Partial<Record<AgencyTaskStatus, string>> = {
  in_progress: "Start",
  blocked: "Block",
  done: "Complete",
  canceled: "Cancel",
  todo: "Reopen",
};

export default async function AgencyTasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const workspace = await requireDashboardWorkspace("/app/agency/tasks");
  const live = isFeatureEnabled("agencyClientsLive");
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const created = params.created === "1" || params.created === "true";
  const updated = params.updated === "1" || params.updated === "true";

  if (!live) {
    return (
      <div className="space-y-6">
        <PageHeader title="Tasks" description="Client-scoped assignments for agency delivery." />
        <GatedPanel
          title="Tasks unavailable"
          description="Client-scoped tasks stay unavailable until multi-client workspaces are enabled."
        />
      </div>
    );
  }

  const [{ available: linksAvailable, links }, { available, tasks }] =
    await Promise.all([
      loadAgencyClientLinks(workspace.active.organizationId),
      loadAgencyTasks(workspace.active.organizationId),
    ]);

  const canWrite =
    workspace.active.organization.orgType === "agency" &&
    (workspace.active.role === "owner" || workspace.active.role === "admin");

  const open = tasks.filter((t) => t.status !== "done" && t.status !== "canceled");
  const closed = tasks.filter((t) => t.status === "done" || t.status === "canceled");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description="Client-scoped assignments with valid transitions, overdue tracking, and activity history."
      />

      <ErrorBanner code={error} />
      {created ? (
        <p className="text-sm text-success" role="status">
          Task created and ready for delivery.
        </p>
      ) : null}
      {updated ? (
        <p className="text-sm text-success" role="status">
          Task status updated.
        </p>
      ) : null}

      {!available || !linksAvailable ? (
        <EmptyState
          title="Tasks unavailable"
          description="Unavailable without a configured database — no fabricated assignments."
        />
      ) : (
        <>
          {canWrite ? (
            <SectionPanel title="Create task">
              {links.length === 0 ? (
                <EmptyState
                  title="No linked clients"
                  description="Link a client workspace first, then create client-scoped tasks."
                />
              ) : (
                <form action={createTaskAction} className="grid max-w-xl gap-3">
                  <label className="grid gap-1 text-sm" htmlFor="client_organization_id">
                    <span className="font-medium">Linked client</span>
                    <select
                      id="client_organization_id"
                      name="client_organization_id"
                      required
                      className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink"
                      defaultValue={links[0]?.clientOrganizationId}
                    >
                      {links.map((link) => (
                        <option key={link.id} value={link.clientOrganizationId}>
                          {link.displayName ?? link.clientOrganizationId}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm" htmlFor="title">
                    <span className="font-medium">Title</span>
                    <Input
                      id="title"
                      name="title"
                      maxLength={200}
                      required
                      placeholder="Ship creative revisions"
                    />
                  </label>
                  <label className="grid gap-1 text-sm" htmlFor="description">
                    <span className="font-medium">Description (optional)</span>
                    <textarea
                      id="description"
                      name="description"
                      maxLength={4000}
                      rows={3}
                      className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"
                      placeholder="Acceptance notes for the linked client"
                    />
                  </label>
                  <label className="grid gap-1 text-sm" htmlFor="due_at">
                    <span className="font-medium">Due date (optional)</span>
                    <Input id="due_at" name="due_at" type="datetime-local" />
                  </label>
                  <div>
                    <Button type="submit" size="sm">
                      Create task
                    </Button>
                  </div>
                </form>
              )}
            </SectionPanel>
          ) : null}

          <SectionPanel title="Open">
            {open.length === 0 ? (
              <EmptyState
                title="No open tasks"
                description="Assignees must be authorized on the client. Nothing is invented here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {open.map((task) => {
                  const next = allowedTaskTransitions(task.status);
                  return (
                    <li
                      key={task.id}
                      className="flex flex-wrap items-start justify-between gap-3 px-0 py-3 text-sm first:pt-0 last:pb-0"
                    >
                      <div>
                        <div className="font-medium text-ink">{task.title}</div>
                        <div className="text-xs text-ink-muted">
                          {task.clientDisplayName ?? "Linked client"} ·{" "}
                          {STATUS_LABEL[task.status]}
                          {task.dueAt
                            ? ` · due ${new Date(task.dueAt).toLocaleString()}`
                            : ""}
                        </div>
                      </div>
                      {canWrite && next.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {next.map((status) => (
                            <form key={status} action={updateTaskStatusAction}>
                              <input type="hidden" name="task_id" value={task.id} />
                              <input type="hidden" name="to_status" value={status} />
                              <Button
                                type="submit"
                                size="sm"
                                variant={
                                  status === "canceled"
                                    ? "ghost"
                                    : status === "done"
                                      ? "primary"
                                      : "outline"
                                }
                              >
                                {ACTION_LABEL[status] ?? STATUS_LABEL[status]}
                              </Button>
                            </form>
                          ))}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionPanel>

          {closed.length > 0 ? (
            <SectionPanel title="Closed">
              <ul className="divide-y divide-border">
                {closed.slice(0, 20).map((task) => (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-0 py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="font-medium text-ink">{task.title}</div>
                      <div className="text-xs text-ink-muted">
                        {task.clientDisplayName ?? "Linked client"}
                      </div>
                    </div>
                    <span className="text-xs uppercase tracking-wide text-ink-muted">
                      {task.status}
                    </span>
                  </li>
                ))}
              </ul>
            </SectionPanel>
          ) : null}
        </>
      )}
    </div>
  );
}
