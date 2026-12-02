import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { evaluateAgencyGates, assertReportsAllowed } from "@/lib/agency/gates";
import {
  authorizeReportWrite,
  validateReportCreate,
  validateReportStatus,
} from "@/lib/agency/reports";
import { mapReportRpcError } from "@/lib/agency/report-errors";
import { loadAgencyReports } from "@/lib/agency/data";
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
    assertReportsAllowed(gates);
    return { ok: true as const, gates };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_reports_gated";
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

async function requireAgencyReportWriter() {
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
  const authz = authorizeReportWrite({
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
 * Agency client reports — fail-closed without agencyClientsLive + Supabase.
 * Never invents metrics. List scoped to the caller's active agency workspace.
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

  const { available, reports } = await loadAgencyReports(
    workspace.active.organizationId,
  );
  if (!available) {
    return NextResponse.json(
      { ok: false, error: "unavailable", reports: [] },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    reports,
    agencyClientsLive: gated.gates.agencyClientsLiveFlag,
  });
}

export async function POST(request: Request) {
  const writer = await requireAgencyReportWriter();
  if (!writer.ok) return writer.response;

  let body: {
    title?: string;
    sourceLabel?: string;
    periodStart?: string | null;
    periodEnd?: string | null;
    clientOrganizationId?: string;
    metrics?: Record<string, number> | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const title = String(body.title ?? "").trim();
  const sourceLabel = String(body.sourceLabel ?? "").trim();
  const clientOrganizationId = String(body.clientOrganizationId ?? "").trim();
  const periodStart =
    body.periodStart != null ? String(body.periodStart).trim() : null;
  const periodEnd = body.periodEnd != null ? String(body.periodEnd).trim() : null;
  // API accepts metrics only when explicitly provided; never invent defaults.
  const metrics =
    body.metrics && typeof body.metrics === "object" ? body.metrics : null;

  const valid = validateReportCreate({
    title,
    sourceLabel,
    periodStart: periodStart || null,
    periodEnd: periodEnd || null,
    clientOrganizationId,
    metrics,
  });
  if (!valid.ok) {
    return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
  }
  if (!clientOrganizationId) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const { data, error } = await writer.supabase.rpc("agency_create_report", {
    p_agency_organization_id: writer.workspace.active.organizationId,
    p_client_organization_id: clientOrganizationId,
    p_title: title,
    p_source_label: sourceLabel,
    p_period_start: periodStart || null,
    p_period_end: periodEnd || null,
    p_metrics: metrics,
  });

  if (error) {
    const code = mapReportRpcError(error.message);
    const status =
      code === "forbidden" || code === "link_inactive"
        ? 403
        : code === "not_found"
          ? 404
          : 400;
    return NextResponse.json({ ok: false, error: code }, { status });
  }

  return NextResponse.json({ ok: true, reportId: data }, { status: 201 });
}

/** PATCH — publish or archive a report. */
export async function PATCH(request: Request) {
  const writer = await requireAgencyReportWriter();
  if (!writer.ok) return writer.response;

  let body: {
    reportId?: string;
    toStatus?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const reportId = String(body.reportId ?? "").trim();
  if (!reportId) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const parsed = validateReportStatus(String(body.toStatus ?? "").trim());
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }
  if (parsed.status === "draft") {
    return NextResponse.json({ ok: false, error: "invalid_transition" }, { status: 400 });
  }

  const { error } = await writer.supabase.rpc("agency_update_report_status", {
    p_report_id: reportId,
    p_to_status: parsed.status,
  });

  if (error) {
    const code = mapReportRpcError(error.message);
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
