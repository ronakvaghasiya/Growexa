import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { evaluateAgencyGates, assertTeamAllowed } from "@/lib/agency/gates";
import {
  assertCanInviteRole,
  authorizeTeamInviteMutation,
  createInvitationToken,
  defaultInvitationExpiry,
  validateInvitationCreate,
} from "@/lib/agency/invitations";
import { mapInviteRpcError } from "@/lib/agency/invitation-errors";
import { loadAgencyTeamInvitations } from "@/lib/agency/data";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady, createDashboardSupabase } from "@/lib/supabase";
import { tryLoadDashboardWorkspace } from "@/lib/workspace";
import { buildPrincipal } from "@/lib/nav";
import type { AgencyTeamRole } from "@/lib/agency/types";

function gatesOrError() {
  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: dashboardSupabaseReady(),
  });
  try {
    assertTeamAllowed(gates);
    return { ok: true as const, gates };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_team_gated";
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

async function requireAgencyTeamWriter() {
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
  const authz = authorizeTeamInviteMutation({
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
 * Agency team invitations — fail-closed without agencyClientsLive + Supabase.
 * Never invents invite rows. List scoped to the caller's active agency workspace.
 * Email delivery is not claimed — persistence only until SMTP is configured.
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

  // List: owner/admin only (same as RLS). Members get forbidden, not empty invent.
  if (workspace.active.role !== "owner" && workspace.active.role !== "admin") {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  const { available, invitations } = await loadAgencyTeamInvitations(
    workspace.active.organizationId,
  );
  if (!available) {
    return NextResponse.json(
      { ok: false, error: "unavailable", invitations: [] },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    invitations,
    emailDelivery: "pending_smtp",
    agencyClientsLive: gated.gates.agencyClientsLiveFlag,
  });
}

export async function POST(request: Request) {
  const writer = await requireAgencyTeamWriter();
  if (!writer.ok) return writer.response;

  let body: {
    email?: string;
    teamRole?: AgencyTeamRole;
    expiresAt?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const now = new Date();
  const expiresAt = body.expiresAt ?? defaultInvitationExpiry(now, 7);
  const email = String(body.email ?? "").trim().toLowerCase();
  const teamRole = (body.teamRole ?? "staff") as AgencyTeamRole;

  const valid = validateInvitationCreate({
    email,
    teamRole,
    expiresAt,
    now: now.toISOString(),
  });
  if (!valid.ok) {
    return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
  }

  const grant = assertCanInviteRole({
    orgRole: writer.workspace.active.role,
    teamRole,
  });
  if (!grant.ok) {
    return NextResponse.json({ ok: false, error: grant.error }, { status: 403 });
  }

  const { tokenHash } = createInvitationToken();
  const { data, error } = await writer.supabase.rpc("agency_create_team_invitation", {
    p_agency_organization_id: writer.workspace.active.organizationId,
    p_email: email,
    p_team_role: teamRole,
    p_token_hash: tokenHash,
    p_expires_at: expiresAt,
  });

  if (error) {
    const code = mapInviteRpcError(error.message);
    const status = code === "forbidden" || code === "privilege_escalation" ? 403 : code === "not_found" ? 404 : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json(
    {
      ok: true,
      invitationId: data,
      emailDelivery: "pending_smtp",
      message: "Invitation saved. Email delivery pending SMTP configuration.",
    },
    { status: 201 },
  );
}

export async function DELETE(request: Request) {
  const writer = await requireAgencyTeamWriter();
  if (!writer.ok) return writer.response;

  const url = new URL(request.url);
  let id = url.searchParams.get("invitationId")?.trim() || null;

  if (!id) {
    try {
      const body = (await request.json()) as { invitationId?: string };
      id = body.invitationId ? String(body.invitationId).trim() : null;
    } catch {
      id = null;
    }
  }

  if (!id) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const { error } = await writer.supabase.rpc("agency_revoke_team_invitation", {
    p_invitation_id: id,
  });

  if (error) {
    const code = mapInviteRpcError(error.message);
    const status = code === "forbidden" ? 403 : code === "not_found" ? 404 : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json({ ok: true });
}
