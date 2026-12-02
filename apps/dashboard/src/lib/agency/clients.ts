import type { AgencyClientLink } from "./types";

export function validateClientCreate(input: {
  agencyOrganizationId: string;
  clientOrganizationId: string;
  displayName?: string | null;
}): { ok: true } | { ok: false; error: string } {
  if (!input.agencyOrganizationId || !input.clientOrganizationId) {
    return { ok: false, error: "invalid_input" };
  }
  if (input.agencyOrganizationId === input.clientOrganizationId) {
    return { ok: false, error: "same_organization" };
  }
  if (input.displayName != null) {
    const name = input.displayName.trim();
    if (name.length < 1 || name.length > 160) {
      return { ok: false, error: "invalid_display_name" };
    }
  }
  return { ok: true };
}

/** No implicit access — only active non-revoked links. */
export function isClientAuthorized(
  links: AgencyClientLink[],
  agencyOrganizationId: string,
  clientOrganizationId: string,
): boolean {
  return links.some(
    (l) =>
      l.agencyOrganizationId === agencyOrganizationId &&
      l.clientOrganizationId === clientOrganizationId &&
      l.status === "active" &&
      l.revokedAt == null,
  );
}

export function revokeClientLink(
  link: AgencyClientLink,
  revokedAt: string,
): AgencyClientLink {
  return {
    ...link,
    status: "revoked",
    revokedAt,
  };
}

/** Immediate effect: revoked links never authorize. */
export function filterAuthorizedClients(
  links: AgencyClientLink[],
  agencyOrganizationId: string,
): AgencyClientLink[] {
  return links.filter(
    (l) =>
      l.agencyOrganizationId === agencyOrganizationId &&
      l.status === "active" &&
      l.revokedAt == null,
  );
}

export function detectDuplicateActiveLink(
  links: AgencyClientLink[],
  agencyOrganizationId: string,
  clientOrganizationId: string,
): boolean {
  return isClientAuthorized(links, agencyOrganizationId, clientOrganizationId);
}
