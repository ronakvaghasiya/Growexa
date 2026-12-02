"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { assertBrandingAllowed, evaluateAgencyGates } from "./gates";
import { isFeatureEnabled } from "../feature-flags";
import { authorizeBrandingWrite, validateBrandingUpdate } from "./branding";
import { mapBrandingRpcError } from "./branding-errors";

const BRANDING_PATH = "/app/agency/branding";

function deny(code: string): never {
  redirect(`${BRANDING_PATH}?error=${encodeURIComponent(code)}`);
}

function succeed(): never {
  redirect(`${BRANDING_PATH}?saved=1`);
}

async function requireAgencyBrandingWrite() {
  if (!dashboardSupabaseReady()) deny("supabase_unconfigured");

  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: true,
  });
  try {
    assertBrandingAllowed(gates);
  } catch (e) {
    deny(e instanceof Error ? e.message : "agency_branding_gated");
  }

  const workspace = await requireDashboardWorkspace(BRANDING_PATH);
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
  if (!authz.ok) deny(authz.error);

  return {
    workspace,
    supabase: await createDashboardSupabase(),
  };
}

/** Upsert agency branding + optional brand display name. */
export async function upsertBrandingAction(formData: FormData) {
  const { workspace, supabase } = await requireAgencyBrandingWrite();
  const agencyOrganizationId = workspace.active.organizationId;

  const displayName = String(formData.get("display_name") ?? "").trim();
  const logoStoragePath = String(formData.get("logo_storage_path") ?? "").trim();
  const primaryColor = String(formData.get("primary_color") ?? "").trim();
  const accentColor = String(formData.get("accent_color") ?? "").trim();
  const disclosureText = String(formData.get("disclosure_text") ?? "").trim();
  const whiteLabelEnabled = formData.get("white_label_enabled") === "on";

  const valid = validateBrandingUpdate({
    displayName: displayName || null,
    logoStoragePath: logoStoragePath || null,
    primaryColor: primaryColor || null,
    accentColor: accentColor || null,
    disclosureText:
      disclosureText || "Prepared by Growexa for authorized client review.",
    whiteLabelEnabled,
  });
  if (!valid.ok) deny(valid.error);

  const { data, error } = await supabase.rpc("agency_upsert_branding", {
    p_agency_organization_id: agencyOrganizationId,
    p_logo_storage_path: logoStoragePath || null,
    p_primary_color: primaryColor || null,
    p_accent_color: accentColor || null,
    p_disclosure_text:
      disclosureText || "Prepared by Growexa for authorized client review.",
    p_white_label_enabled: whiteLabelEnabled,
    p_display_name: displayName || null,
  });

  if (error) {
    deny(mapBrandingRpcError(error.message));
  }
  if (!data) deny("update_failed");

  revalidatePath(BRANDING_PATH);
  revalidatePath("/app/agency/reports");
  revalidatePath("/app/agency/settings");
  succeed();
}
