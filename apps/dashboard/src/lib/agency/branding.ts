import type { OrgMemberRole, SelfServeRole } from "@growexa/auth";
import type { AgencyBranding } from "./types";

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const DEFAULT_DISCLOSURE = "Prepared by Growexa for authorized client review.";

export function validateBrandingUpdate(input: {
  displayName?: string | null;
  logoStoragePath?: string | null;
  primaryColor?: string | null;
  accentColor?: string | null;
  disclosureText?: string;
  whiteLabelEnabled?: boolean;
}): { ok: true; value: Partial<AgencyBranding> } | { ok: false; error: string } {
  const value: Partial<AgencyBranding> = {};

  if (input.displayName !== undefined) {
    const name = input.displayName?.trim() || null;
    if (name !== null && name.length > 160) {
      return { ok: false, error: "invalid_display_name" };
    }
    value.displayName = name;
  }

  if (input.logoStoragePath !== undefined) {
    const path = input.logoStoragePath?.trim() ?? null;
    if (path !== null) {
      if (path.length < 1 || path.length > 500) {
        return { ok: false, error: "invalid_logo_path" };
      }
      // Only allow storage-relative paths — no remote unlicensed assets.
      if (path.includes("://") || path.startsWith("//")) {
        return { ok: false, error: "remote_logo_forbidden" };
      }
    }
    value.logoStoragePath = path;
  }

  if (input.primaryColor !== undefined) {
    const c = input.primaryColor?.trim() ?? null;
    if (c !== null && !HEX_RE.test(c)) {
      return { ok: false, error: "invalid_primary_color" };
    }
    value.primaryColor = c;
  }

  if (input.accentColor !== undefined) {
    const c = input.accentColor?.trim() ?? null;
    if (c !== null && !HEX_RE.test(c)) {
      return { ok: false, error: "invalid_accent_color" };
    }
    value.accentColor = c;
  }

  if (input.disclosureText !== undefined) {
    const d = input.disclosureText.trim();
    if (d.length < 1 || d.length > 1000) {
      return { ok: false, error: "invalid_disclosure" };
    }
    // Preserve required Growexa attribution fragment.
    if (!/growexa/i.test(d)) {
      return { ok: false, error: "disclosure_must_mention_growexa" };
    }
    value.disclosureText = d;
  }

  if (input.whiteLabelEnabled !== undefined) {
    value.whiteLabelEnabled = input.whiteLabelEnabled;
  }

  return { ok: true, value };
}

/** Server-side gate for upsert — agency workspace + owner/admin. */
export function authorizeBrandingWrite(input: {
  orgType: SelfServeRole | string;
  orgRole: OrgMemberRole | string;
  canManageOrg: boolean;
}): { ok: true } | { ok: false; error: "forbidden" | "not_agency_workspace" } {
  if (input.orgType !== "agency") {
    return { ok: false, error: "not_agency_workspace" };
  }
  if (!input.canManageOrg) {
    return { ok: false, error: "forbidden" };
  }
  if (input.orgRole !== "owner" && input.orgRole !== "admin") {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

/** Cross-tenant denial — branding row must belong to active agency workspace. */
export function assertBrandingBelongsToAgency(
  branding: AgencyBranding,
  agencyOrganizationId: string,
): { ok: true } | { ok: false; error: "forbidden" } {
  if (branding.agencyOrganizationId !== agencyOrganizationId) {
    return { ok: false, error: "forbidden" };
  }
  return { ok: true };
}

export function defaultBranding(agencyOrganizationId: string): AgencyBranding {
  return {
    agencyOrganizationId,
    displayName: null,
    logoStoragePath: null,
    primaryColor: null,
    accentColor: null,
    disclosureText: DEFAULT_DISCLOSURE,
    whiteLabelEnabled: false,
  };
}
