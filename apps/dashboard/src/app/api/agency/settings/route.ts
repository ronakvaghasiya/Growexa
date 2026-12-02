import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { evaluateAgencyGates, assertSettingsAllowed } from "@/lib/agency/gates";
import { authorizeSettingsWrite, validateWorkspaceSettings } from "@/lib/agency/workspace";
import { mapWorkspaceSettingsRpcError } from "@/lib/agency/workspace-errors";
import { loadAgencyWorkspaceSettings } from "@/lib/agency/data";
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
    assertSettingsAllowed(gates);
    return { ok: true as const, gates };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_settings_gated";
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

async function requireAgencySettingsWriter() {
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
  const authz = authorizeSettingsWrite({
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
 * Agency workspace settings — fail-closed without agencyClientsLive + Supabase.
 * Owner/admin only for writes; never invents timezone/notes.
 */
export async function GET() {
  const gated = gatesOrError();
  if (!gated.ok) return gated.response;

  const workspace = await tryLoadDashboardWorkspace();
  if (!workspace) {
    return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });
  }

  const { available, settings, persisted } = await loadAgencyWorkspaceSettings(
    workspace.active.organizationId,
  );
  if (!available) {
    return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });
  }

  return NextResponse.json({ ok: true, settings, persisted });
}

export async function PUT(request: Request) {
  const writer = await requireAgencySettingsWriter();
  if (!writer.ok) return writer.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const displayName =
    typeof body.displayName === "string" ? body.displayName.trim() : "";
  const timezone = typeof body.timezone === "string" ? body.timezone.trim() : "";
  const notes = typeof body.notes === "string" ? body.notes.trim() : "";

  const valid = validateWorkspaceSettings({
    displayName: displayName || null,
    timezone,
    notes: notes || null,
  });
  if (!valid.ok) {
    return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
  }

  const { data, error } = await writer.supabase.rpc("agency_upsert_workspace_settings", {
    p_agency_organization_id: writer.workspace.active.organizationId,
    p_display_name: displayName || null,
    p_timezone: timezone,
    p_notes: notes || null,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: mapWorkspaceSettingsRpcError(error.message) },
      { status: 400 },
    );
  }
  if (!data) {
    return NextResponse.json({ ok: false, error: "update_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, agencyOrganizationId: data });
}
