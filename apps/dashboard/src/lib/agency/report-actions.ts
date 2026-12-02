"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { assertReportsAllowed, evaluateAgencyGates } from "./gates";
import { isFeatureEnabled } from "../feature-flags";
import {
  authorizeReportWrite,
  validateReportCreate,
  validateReportStatus,
} from "./reports";
import { mapReportRpcError } from "./report-errors";

const REPORTS_PATH = "/app/agency/reports";

function deny(code: string): never {
  redirect(`${REPORTS_PATH}?error=${encodeURIComponent(code)}`);
}

function succeed(flag: "created" | "updated"): never {
  redirect(`${REPORTS_PATH}?${flag}=1`);
}

async function requireAgencyReportWrite() {
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");

  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: true,
  });
  try {
    assertReportsAllowed(gates);
  } catch (e) {
    deny(e instanceof Error ? e.message : "agency_reports_gated");
  }

  const workspace = await requireDashboardWorkspace(REPORTS_PATH);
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
  if (!authz.ok) deny(authz.error);

  return {
    workspace,
    supabase: await createDashboardSupabase(),
  };
}

/** Create a client-scoped report draft — metrics stay null unless sourced. */
export async function createReportAction(formData: FormData) {
  const { workspace, supabase } = await requireAgencyReportWrite();
  const agencyOrganizationId = workspace.active.organizationId;

  const title = String(formData.get("title") ?? "").trim();
  const sourceLabel = String(formData.get("source_label") ?? "").trim();
  const periodStartRaw = String(formData.get("period_start") ?? "").trim();
  const periodEndRaw = String(formData.get("period_end") ?? "").trim();
  const clientOrganizationId = String(
    formData.get("client_organization_id") ?? "",
  ).trim();

  const valid = validateReportCreate({
    title,
    sourceLabel,
    periodStart: periodStartRaw || null,
    periodEnd: periodEndRaw || null,
    clientOrganizationId,
    metrics: null,
  });
  if (!valid.ok) deny(valid.error);
  if (!clientOrganizationId) deny("invalid_input");

  const { data, error } = await supabase.rpc("agency_create_report", {
    p_agency_organization_id: agencyOrganizationId,
    p_client_organization_id: clientOrganizationId,
    p_title: title,
    p_source_label: sourceLabel,
    p_period_start: periodStartRaw || null,
    p_period_end: periodEndRaw || null,
    p_metrics: null,
  });

  if (error) {
    deny(mapReportRpcError(error.message));
  }
  if (!data) deny("create_failed");

  revalidatePath(REPORTS_PATH);
  revalidatePath("/app/agency/dashboard");
  succeed("created");
}

/** Publish or archive a report via the allowed status transition matrix. */
export async function updateReportStatusAction(formData: FormData) {
  const { supabase } = await requireAgencyReportWrite();
  const reportId = String(formData.get("report_id") ?? "").trim();
  const toStatusRaw = String(formData.get("to_status") ?? "").trim();

  if (!reportId) deny("invalid_input");

  const parsed = validateReportStatus(toStatusRaw);
  if (!parsed.ok) deny(parsed.error);
  if (parsed.status === "draft") deny("invalid_transition");

  const { error } = await supabase.rpc("agency_update_report_status", {
    p_report_id: reportId,
    p_to_status: parsed.status,
  });

  if (error) {
    deny(mapReportRpcError(error.message));
  }

  revalidatePath(REPORTS_PATH);
  revalidatePath("/app/agency/dashboard");
  succeed("updated");
}
