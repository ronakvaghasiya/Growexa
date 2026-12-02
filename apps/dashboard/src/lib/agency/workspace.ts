import type { AgencyWorkspaceSettings } from "./types";

const TIMEZONE_RE = /^[A-Za-z_]+\/[A-Za-z0-9_+-]+$/;

export function validateWorkspaceSettings(input: {
  displayName?: string | null;
  timezone?: string;
  notes?: string | null;
}): { ok: true; value: Partial<AgencyWorkspaceSettings> } | { ok: false; error: string } {
  const value: Partial<AgencyWorkspaceSettings> = {};

  if (input.displayName !== undefined) {
    const name = input.displayName?.trim() ?? null;
    if (name !== null && (name.length < 1 || name.length > 160)) {
      return { ok: false, error: "invalid_display_name" };
    }
    value.displayName = name;
  }

  if (input.timezone !== undefined) {
    const tz = input.timezone.trim();
    if (!tz || tz.length > 64 || !TIMEZONE_RE.test(tz)) {
      return { ok: false, error: "invalid_timezone" };
    }
    value.timezone = tz;
  }

  if (input.notes !== undefined) {
    const notes = input.notes?.trim() ?? null;
    if (notes !== null && (notes.length < 1 || notes.length > 4000)) {
      return { ok: false, error: "invalid_notes" };
    }
    value.notes = notes;
  }

  return { ok: true, value };
}

/** Workspace switch: only explicit memberships — never invent orgs. */
export function resolveActiveWorkspace<T extends { organizationId: string }>(input: {
  memberships: T[];
  requestedId: string | null | undefined;
}): T | null {
  if (input.memberships.length === 0) return null;
  if (input.requestedId) {
    const match = input.memberships.find((m) => m.organizationId === input.requestedId);
    if (match) return match;
  }
  return input.memberships[0] ?? null;
}

export function assertWorkspaceMembership(
  memberships: { organizationId: string }[],
  organizationId: string,
): boolean {
  return memberships.some((m) => m.organizationId === organizationId);
}
