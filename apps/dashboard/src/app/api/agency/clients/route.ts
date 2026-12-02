import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { evaluateAgencyGates, assertClientsAllowed } from "@/lib/agency/gates";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady, createDashboardSupabase } from "@/lib/supabase";
import { loadAgencyClientLinks } from "@/lib/agency/data";
import { authorizeClientLinkMutation, validateClientCreate } from "@/lib/agency/clients";
import { mapRpcError } from "@/lib/agency/client-link-errors";
import { tryLoadDashboardWorkspace } from "@/lib/workspace";
import { buildPrincipal } from "@/lib/nav";

function gatesOrError() {
  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: dashboardSupabaseReady(),
  });
  try {
    assertClientsAllowed(gates);
    return { ok: true as const, gates };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_clients_gated";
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

async function requireAgencyWriter() {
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
  const authz = authorizeClientLinkMutation({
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
 * Agency client links — fail-closed without agencyClientsLive + Supabase.
 * Never invents client rows. List scoped to the caller's active agency workspace.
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

  const { available, links } = await loadAgencyClientLinks(workspace.active.organizationId);
  if (!available) {
    return NextResponse.json(
      { ok: false, error: "unavailable", clients: [] },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    clients: links,
    agencyClientsLive: gated.gates.agencyClientsLiveFlag,
  });
}

export async function POST(request: Request) {
  const writer = await requireAgencyWriter();
  if (!writer.ok) return writer.response;

  let body: { displayName?: string; clientOrganizationId?: string | null };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const displayName = String(body.displayName ?? "").trim();
  const clientOrganizationId = body.clientOrganizationId
    ? String(body.clientOrganizationId).trim()
    : null;
  const agencyOrganizationId = writer.workspace.active.organizationId;

  if (clientOrganizationId) {
    const valid = validateClientCreate({
      agencyOrganizationId,
      clientOrganizationId,
      displayName,
    });
    if (!valid.ok) {
      return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
    }
  } else if (!displayName || displayName.length > 160) {
    return NextResponse.json({ ok: false, error: "invalid_display_name" }, { status: 400 });
  }

  const { data, error } = await writer.supabase.rpc("agency_create_client_link", {
    p_agency_organization_id: agencyOrganizationId,
    p_display_name: displayName,
    p_client_organization_id: clientOrganizationId,
  });

  if (error) {
    const code = mapRpcError(error.message);
    const status = code === "forbidden" ? 403 : code === "not_found" ? 404 : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json({ ok: true, linkId: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const writer = await requireAgencyWriter();
  if (!writer.ok) return writer.response;

  const url = new URL(request.url);
  let id = url.searchParams.get("linkId")?.trim() || null;

  if (!id) {
    try {
      const body = (await request.json()) as { linkId?: string };
      id = body.linkId ? String(body.linkId).trim() : null;
    } catch {
      id = null;
    }
  }

  if (!id) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const { error } = await writer.supabase.rpc("agency_revoke_client_link", {
    p_link_id: id,
  });

  if (error) {
    const code = mapRpcError(error.message);
    const status = code === "forbidden" ? 403 : code === "not_found" ? 404 : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json({ ok: true });
}
