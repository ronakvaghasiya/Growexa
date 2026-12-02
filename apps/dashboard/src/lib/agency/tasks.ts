import { canPerform } from "./permissions";
import type { AgencyTask, AgencyTaskStatus, AgencyTeamRole } from "./types";

const TRANSITIONS: Record<AgencyTaskStatus, readonly AgencyTaskStatus[]> = {
  todo: ["in_progress", "blocked", "canceled"],
  in_progress: ["blocked", "done", "todo", "canceled"],
  blocked: ["todo", "in_progress", "canceled"],
  done: ["todo"],
  canceled: [],
};

export function validateTaskCreate(input: {
  title: string;
  description?: string | null;
  dueAt?: string | null;
}): { ok: true } | { ok: false; error: string } {
  const title = input.title.trim();
  if (title.length < 1 || title.length > 200) {
    return { ok: false, error: "invalid_title" };
  }
  if (input.description != null) {
    const d = input.description.trim();
    if (d.length < 1 || d.length > 4000) {
      return { ok: false, error: "invalid_description" };
    }
  }
  if (input.dueAt != null && !Number.isFinite(Date.parse(input.dueAt))) {
    return { ok: false, error: "invalid_due_at" };
  }
  return { ok: true };
}

export function canAssignTask(input: {
  actorRole: AgencyTeamRole | null;
  linkActive: boolean;
  permissionRevoked: boolean;
  assigneeAuthorized: boolean;
}): boolean {
  if (!input.assigneeAuthorized) return false;
  return canPerform({
    role: input.actorRole,
    action: "client:assign",
    linkActive: input.linkActive,
    permissionRevoked: input.permissionRevoked,
  });
}

export function transitionTask(
  task: AgencyTask,
  to: AgencyTaskStatus,
): { ok: true; task: AgencyTask } | { ok: false; error: string } {
  const allowed = TRANSITIONS[task.status];
  if (!allowed.includes(to)) {
    return { ok: false, error: "invalid_transition" };
  }
  return { ok: true, task: { ...task, status: to } };
}

export function isOverdue(task: AgencyTask, now: string): boolean {
  if (!task.dueAt) return false;
  if (task.status === "done" || task.status === "canceled") return false;
  return Date.parse(task.dueAt) < Date.parse(now);
}
