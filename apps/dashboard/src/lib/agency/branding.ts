import type { AgencyBranding } from "./types";

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const DEFAULT_DISCLOSURE = "Prepared by Growexa for authorized client review.";

export function validateBrandingUpdate(input: {
  logoStoragePath?: string | null;
  primaryColor?: string | null;
  accentColor?: string | null;
  disclosureText?: string;
  whiteLabelEnabled?: boolean;
}): { ok: true; value: Partial<AgencyBranding> } | { ok: false; error: string } {
  const value: Partial<AgencyBranding> = {};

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

export function defaultBranding(agencyOrganizationId: string): AgencyBranding {
  return {
    agencyOrganizationId,
    logoStoragePath: null,
    primaryColor: null,
    accentColor: null,
    disclosureText: DEFAULT_DISCLOSURE,
    whiteLabelEnabled: false,
  };
}
