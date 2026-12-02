import type { OrgMemberRole, SelfServeRole } from "@growexa/auth";
import { canPerform } from "./permissions";
import type { AgencyTask, AgencyTaskStatus, AgencyTeamRole } from "./types";

const TRANSITIONS: Record<AgencyTaskStatus, readonly AgencyTaskStatus[]> = {
  todo: ["in_progress", "blocked", "canceled"],
  in_progress: ["blocked", "done", "todo", "canceled"],
  blocked: ["todo", "in_progress", "canceled"],
  done: ["todo"],
  canceled: [],
};

export function allowedTaskTransitions(
  status: AgencyTaskStatus,
): readonly AgencyTaskStatus[] {
  return TRANSITIONS[status];
}

export function validateTaskCreate(input: {
  title: string;
  description?: string | null;
  dueAt?: string | null;
  clientOrganizationId?: string;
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
  if (input.dueAt != null && input.dueAt !== "") {
    if (!Number.isFinite(Date.parse(input.dueAt))) {
      return { ok: false, error: "invalid_due_at" };
    }
  }
  if (input.clientOrganizationId != null) {
    const id = input.clientOrganizationId.trim();
    if (!id) return { ok: false, error: "invalid_input" };
  }
  return { ok: true };
}

/** Server-side gate for create — agency workspace + org:manage equivalent. */
export function authorizeTaskWrite(input: {
  orgType: SelfServeRole | string;
  orgRole: OrgMemberRole | string;
  canManageOrg: boolean;
}): { ok: true } | { ok: false; error: "forbidden" | "not_agency_workspace" } {
  if (input.orgType !== "agency") {
    return { ok: false, error: "not_agency_workspace" };
  }
  if (!input.canManageOrg) {
    return { ok: false, error: "forbidden" };
  }
  if (input.orgRole !== "owner" && input.orgRole !== "admin") {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

/** Cross-tenant denial — task must belong to active agency workspace. */
export function assertTaskBelongsToAgency(
  task: AgencyTask,
  agencyOrganizationId: string,
): { ok: true } | { ok: false; error: "forbidden" } {
  if (task.agencyOrganizationId !== agencyOrganizationId) {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

export function validateTaskStatus(
  value: string,
): { ok: true; status: AgencyTaskStatus } | { ok: false; error: string } {
  if (
    value === "todo" ||
    value === "in_progress" ||
    value === "blocked" ||
    value === "done" ||
    value === "canceled"
  ) {
    return { ok: true, status: value };
  }
  return { ok: false, error: "invalid_status" };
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
