"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { assertTasksAllowed, evaluateAgencyGates } from "./gates";
import { isFeatureEnabled } from "../feature-flags";
import {
  authorizeTaskWrite,
  validateTaskCreate,
  validateTaskStatus,
} from "./tasks";
import { mapTaskRpcError } from "./task-errors";

const TASKS_PATH = "/app/agency/tasks";

function deny(code: string): never {
  redirect(`${TASKS_PATH}?error=${encodeURIComponent(code)}`);
}

function succeed(flag: "created" | "updated"): never {
  redirect(`${TASKS_PATH}?${flag}=1`);
}

async function requireAgencyTaskWrite() {
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");

  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: true,
  });
  try {
    assertTasksAllowed(gates);
  } catch (e) {
    deny(e instanceof Error ? e.message : "agency_tasks_gated");
  }

  const workspace = await requireDashboardWorkspace(TASKS_PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });

  const authz = authorizeTaskWrite({
    orgType: workspace.active.organization.orgType,
    orgRole: workspace.active.role,
    canManageOrg: can(principal, "org:manage"),
  });
  if (!authz.ok) deny(authz.error);

  return {
    workspace,
    supabase: await createDashboardSupabase(),
  };
}

/** Create a client-scoped task against an active linked client. */
export async function createTaskAction(formData: FormData) {
  const { workspace, supabase } = await requireAgencyTaskWrite();
  const agencyOrganizationId = workspace.active.organizationId;

  const title = String(formData.get("title") ?? "").trim();
  const descriptionRaw = String(formData.get("description") ?? "").trim();
  const dueAtRaw = String(formData.get("due_at") ?? "").trim();
  const clientOrganizationId = String(formData.get("client_organization_id") ?? "").trim();

  const valid = validateTaskCreate({
    title,
    description: descriptionRaw || null,
    dueAt: dueAtRaw || null,
    clientOrganizationId,
  });
  if (!valid.ok) deny(valid.error);
  if (!clientOrganizationId) deny("invalid_input");

  const dueAtIso = dueAtRaw
    ? new Date(dueAtRaw).toISOString()
    : null;

  const { data, error } = await supabase.rpc("agency_create_task", {
    p_agency_organization_id: agencyOrganizationId,
    p_client_organization_id: clientOrganizationId,
    p_title: title,
    p_description: descriptionRaw || null,
    p_due_at: dueAtIso,
    p_assignee_user_id: null,
  });

  if (error) {
    deny(mapTaskRpcError(error.message));
  }
  if (!data) deny("create_failed");

  revalidatePath(TASKS_PATH);
  revalidatePath("/app/agency/dashboard");
  succeed("created");
}

/** Advance / cancel / complete a task via the allowed status transition matrix. */
export async function updateTaskStatusAction(formData: FormData) {
  const { supabase } = await requireAgencyTaskWrite();
  const taskId = String(formData.get("task_id") ?? "").trim();
  const toStatusRaw = String(formData.get("to_status") ?? "").trim();

  if (!taskId) deny("invalid_input");

  const parsed = validateTaskStatus(toStatusRaw);
  if (!parsed.ok) deny(parsed.error);

  const { error } = await supabase.rpc("agency_update_task_status", {
    p_task_id: taskId,
    p_to_status: parsed.status,
  });

  if (error) {
    deny(mapTaskRpcError(error.message));
  }

  revalidatePath(TASKS_PATH);
  revalidatePath("/app/agency/dashboard");
  succeed("updated");
}
