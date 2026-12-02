import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { evaluateAgencyGates, assertTasksAllowed } from "@/lib/agency/gates";
import {
  authorizeTaskWrite,
  validateTaskCreate,
  validateTaskStatus,
} from "@/lib/agency/tasks";
import { mapTaskRpcError } from "@/lib/agency/task-errors";
import { loadAgencyTasks } from "@/lib/agency/data";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady, createDashboardSupabase } from "@/lib/supabase";
import { tryLoadDashboardWorkspace } from "@/lib/workspace";
import { buildPrincipal } from "@/lib/nav";

function gatesOrError() {
  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: dashboardSupabaseReady(),
  });
  try {
    assertTasksAllowed(gates);
    return { ok: true as const, gates };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_tasks_gated";
    const status = msg === "supabase_unconfigured" ? 503 : 403;
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: msg, agencyClientsLive: gates.agencyClientsLiveFlag },
        { status },
      ),
    };
  }
}

async function requireAgencyTaskWriter() {
  const gated = gatesOrError();
  if (!gated.ok) return gated;

  const workspace = await tryLoadDashboardWorkspace();
  if (!workspace) {
    return {
      ok: false as const,
      response: NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 }),
    };
  }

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
  if (!authz.ok) {
    return {
      ok: false as const,
      response: NextResponse.json({ ok: false, error: authz.error }, { status: 403 }),
    };
  }

  return {
    ok: true as const,
    workspace,
    supabase: await createDashboardSupabase(),
    gates: gated.gates,
  };
}

/**
 * Agency tasks — fail-closed without agencyClientsLive + Supabase.
 * Never invents task rows. List scoped to the caller's active agency workspace.
 */
export async function GET() {
  const gated = gatesOrError();
  if (!gated.ok) return gated.response;

  const workspace = await tryLoadDashboardWorkspace();
  if (!workspace) {
    return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });
  }

  if (workspace.active.organization.orgType !== "agency") {
    return NextResponse.json({ ok: false, error: "not_agency_workspace" }, { status: 403 });
  }

  if (workspace.active.role !== "owner" && workspace.active.role !== "admin") {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  const { available, tasks } = await loadAgencyTasks(workspace.active.organizationId);
  if (!available) {
    return NextResponse.json(
      { ok: false, error: "unavailable", tasks: [] },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    tasks,
    agencyClientsLive: gated.gates.agencyClientsLiveFlag,
  });
}

export async function POST(request: Request) {
  const writer = await requireAgencyTaskWriter();
  if (!writer.ok) return writer.response;

  let body: {
    title?: string;
    description?: string | null;
    dueAt?: string | null;
    clientOrganizationId?: string;
    assigneeUserId?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const title = String(body.title ?? "").trim();
  const clientOrganizationId = String(body.clientOrganizationId ?? "").trim();
  const description =
    body.description != null ? String(body.description).trim() : null;
  const dueAtRaw = body.dueAt != null ? String(body.dueAt).trim() : null;

  const valid = validateTaskCreate({
    title,
    description: description || null,
    dueAt: dueAtRaw || null,
    clientOrganizationId,
  });
  if (!valid.ok) {
    return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
  }
  if (!clientOrganizationId) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const dueAtIso = dueAtRaw ? new Date(dueAtRaw).toISOString() : null;

  const { data, error } = await writer.supabase.rpc("agency_create_task", {
    p_agency_organization_id: writer.workspace.active.organizationId,
    p_client_organization_id: clientOrganizationId,
    p_title: title,
    p_description: description || null,
    p_due_at: dueAtIso,
    p_assignee_user_id: body.assigneeUserId ? String(body.assigneeUserId) : null,
  });

  if (error) {
    const code = mapTaskRpcError(error.message);
    const status =
      code === "forbidden" ||
      code === "link_inactive" ||
      code === "forbidden_assignee"
        ? 403
        : code === "not_found"
          ? 404
          : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json({ ok: true, taskId: data }, { status: 201 });
}

/** PATCH — update task status (start / block / complete / cancel). */
export async function PATCH(request: Request) {
  const writer = await requireAgencyTaskWriter();
  if (!writer.ok) return writer.response;

  let body: {
    taskId?: string;
    toStatus?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const taskId = String(body.taskId ?? "").trim();
  if (!taskId) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const parsed = validateTaskStatus(String(body.toStatus ?? "").trim());
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  const { error } = await writer.supabase.rpc("agency_update_task_status", {
    p_task_id: taskId,
    p_to_status: parsed.status,
  });

  if (error) {
    const code = mapTaskRpcError(error.message);
    const status =
      code === "forbidden" || code === "link_inactive"
        ? 403
        : code === "not_found"
          ? 404
          : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json({ ok: true });
}
