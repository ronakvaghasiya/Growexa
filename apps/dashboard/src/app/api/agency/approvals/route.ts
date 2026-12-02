import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { evaluateAgencyGates, assertApprovalsAllowed } from "@/lib/agency/gates";
import {
  authorizeApprovalCreate,
  validateApprovalDecision,
  validateApprovalRequest,
} from "@/lib/agency/approvals";
import { mapApprovalRpcError } from "@/lib/agency/approval-errors";
import { loadAgencyApprovals } from "@/lib/agency/data";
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
    assertApprovalsAllowed(gates);
    return { ok: true as const, gates };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_approvals_gated";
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

async function requireAgencyApprovalWriter() {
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
  const authz = authorizeApprovalCreate({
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
 * Agency approvals — fail-closed without agencyClientsLive + Supabase.
 * Never invents approval rows. List scoped to the caller's active agency workspace.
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

  const { available, approvals } = await loadAgencyApprovals(workspace.active.organizationId);
  if (!available) {
    return NextResponse.json(
      { ok: false, error: "unavailable", approvals: [] },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    approvals,
    agencyClientsLive: gated.gates.agencyClientsLiveFlag,
  });
}

export async function POST(request: Request) {
  const writer = await requireAgencyApprovalWriter();
  if (!writer.ok) return writer.response;

  let body: {
    title?: string;
    assetRef?: string | null;
    clientOrganizationId?: string;
    reviewerUserId?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const title = String(body.title ?? "").trim();
  const clientOrganizationId = String(body.clientOrganizationId ?? "").trim();
  const assetRef = body.assetRef != null ? String(body.assetRef).trim() : null;

  const valid = validateApprovalRequest({
    title,
    assetRef: assetRef || null,
    clientOrganizationId,
  });
  if (!valid.ok) {
    return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
  }
  if (!clientOrganizationId) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const { data, error } = await writer.supabase.rpc("agency_create_approval_request", {
    p_agency_organization_id: writer.workspace.active.organizationId,
    p_client_organization_id: clientOrganizationId,
    p_title: title,
    p_asset_ref: assetRef || null,
    p_reviewer_user_id: body.reviewerUserId ? String(body.reviewerUserId) : null,
  });

  if (error) {
    const code = mapApprovalRpcError(error.message);
    const status =
      code === "forbidden" || code === "link_inactive"
        ? 403
        : code === "not_found"
          ? 404
          : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json({ ok: true, requestId: data }, { status: 201 });
}

/** PATCH — decide (approve / reject / cancel) a pending request. */
export async function PATCH(request: Request) {
  const writer = await requireAgencyApprovalWriter();
  if (!writer.ok) return writer.response;

  let body: {
    requestId?: string;
    decision?: string;
    note?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const requestId = String(body.requestId ?? "").trim();
  if (!requestId) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const parsed = validateApprovalDecision(String(body.decision ?? "").trim());
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  const note = body.note != null ? String(body.note).trim() : null;

  const { error } = await writer.supabase.rpc("agency_decide_approval", {
    p_request_id: requestId,
    p_decision: parsed.decision,
    p_note: note || null,
  });

  if (error) {
    const code = mapApprovalRpcError(error.message);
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
