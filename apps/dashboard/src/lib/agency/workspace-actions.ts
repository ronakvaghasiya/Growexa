"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { assertSettingsAllowed, evaluateAgencyGates } from "./gates";
import { isFeatureEnabled } from "../feature-flags";
import { authorizeSettingsWrite, validateWorkspaceSettings } from "./workspace";
import { mapWorkspaceSettingsRpcError } from "./workspace-errors";

const SETTINGS_PATH = "/app/agency/settings";

function deny(code: string): never {
  redirect(`${SETTINGS_PATH}?error=${encodeURIComponent(code)}`);
}

function succeed(): never {
  redirect(`${SETTINGS_PATH}?saved=1`);
}

async function requireAgencySettingsWrite() {
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");

  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: true,
  });
  try {
    assertSettingsAllowed(gates);
  } catch (e) {
    deny(e instanceof Error ? e.message : "agency_settings_gated");
  }

  const workspace = await requireDashboardWorkspace(SETTINGS_PATH);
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
  if (!authz.ok) deny(authz.error);

  return {
    workspace,
    supabase: await createDashboardSupabase(),
  };
}

/** Upsert agency workspace settings (timezone / display name / notes). */
export async function upsertWorkspaceSettingsAction(formData: FormData) {
  const { workspace, supabase } = await requireAgencySettingsWrite();
  const agencyOrganizationId = workspace.active.organizationId;

  const displayName = String(formData.get("display_name") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  const valid = validateWorkspaceSettings({
    displayName: displayName || null,
    timezone,
    notes: notes || null,
  });
  if (!valid.ok) deny(valid.error);

  const { data, error } = await supabase.rpc("agency_upsert_workspace_settings", {
    p_agency_organization_id: agencyOrganizationId,
    p_display_name: displayName || null,
    p_timezone: timezone,
    p_notes: notes || null,
  });

  if (error) {
    deny(mapWorkspaceSettingsRpcError(error.message));
  }
  if (!data) deny("update_failed");

  revalidatePath(SETTINGS_PATH);
  revalidatePath("/app/agency/branding");
  succeed();
}
