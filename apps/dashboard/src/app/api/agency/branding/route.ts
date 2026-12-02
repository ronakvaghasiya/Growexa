import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { evaluateAgencyGates, assertBrandingAllowed } from "@/lib/agency/gates";
import {
  authorizeBrandingWrite,
  validateBrandingUpdate,
} from "@/lib/agency/branding";
import { mapBrandingRpcError } from "@/lib/agency/branding-errors";
import { loadAgencyBranding } from "@/lib/agency/data";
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
    assertBrandingAllowed(gates);
    return { ok: true as const, gates };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_branding_gated";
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

async function requireAgencyBrandingWriter() {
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
  const authz = authorizeBrandingWrite({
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
 * Agency branding — fail-closed without agencyClientsLive + Supabase.
 * Tenant-scoped; never invents logos or colors.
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

  const { available, branding, persisted } = await loadAgencyBranding(
    workspace.active.organizationId,
  );
  if (!available) {
    return NextResponse.json(
      { ok: false, error: "unavailable", branding: null },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    branding,
    persisted,
    agencyClientsLive: gated.gates.agencyClientsLiveFlag,
  });
}

/** PUT — upsert branding for the caller's agency workspace. */
export async function PUT(request: Request) {
  const writer = await requireAgencyBrandingWriter();
  if (!writer.ok) return writer.response;

  let body: {
    displayName?: string | null;
    logoStoragePath?: string | null;
    primaryColor?: string | null;
    accentColor?: string | null;
    disclosureText?: string;
    whiteLabelEnabled?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const displayName =
    body.displayName != null ? String(body.displayName).trim() : null;
  const logoStoragePath =
    body.logoStoragePath != null ? String(body.logoStoragePath).trim() : null;
  const primaryColor =
    body.primaryColor != null ? String(body.primaryColor).trim() : null;
  const accentColor =
    body.accentColor != null ? String(body.accentColor).trim() : null;
  const disclosureText = String(
    body.disclosureText ?? "Prepared by Growexa for authorized client review.",
  ).trim();
  const whiteLabelEnabled = Boolean(body.whiteLabelEnabled);

  const valid = validateBrandingUpdate({
    displayName,
    logoStoragePath,
    primaryColor,
    accentColor,
    disclosureText,
    whiteLabelEnabled,
  });
  if (!valid.ok) {
    return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
  }

  const { data, error } = await writer.supabase.rpc("agency_upsert_branding", {
    p_agency_organization_id: writer.workspace.active.organizationId,
    p_logo_storage_path: logoStoragePath || null,
    p_primary_color: primaryColor || null,
    p_accent_color: accentColor || null,
    p_disclosure_text: disclosureText,
    p_white_label_enabled: whiteLabelEnabled,
    p_display_name: displayName || null,
  });

  if (error) {
    const code = mapBrandingRpcError(error.message);
    const status =
      code === "forbidden" ? 403 : code === "not_found" ? 404 : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json({ ok: true, agencyOrganizationId: data });
}
