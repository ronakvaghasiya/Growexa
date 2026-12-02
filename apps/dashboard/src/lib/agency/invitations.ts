import type { AgencyInvitationStatus, AgencyTeamInvitation, AgencyTeamRole } from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateInvitationCreate(input: {
  email: string;
  teamRole: AgencyTeamRole;
  expiresAt: string;
  now: string;
}): { ok: true } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 320) {
    return { ok: false, error: "invalid_email" };
  }
  if (!["owner", "manager", "staff"].includes(input.teamRole)) {
    return { ok: false, error: "invalid_role" };
  }
  const expires = Date.parse(input.expiresAt);
  const now = Date.parse(input.now);
  if (!Number.isFinite(expires) || !Number.isFinite(now) || expires <= now) {
    return { ok: false, error: "invalid_expiry" };
  }
  return { ok: true };
}

export function invitationUsable(
  invite: AgencyTeamInvitation,
  now: string,
): { ok: true } | { ok: false; error: string } {
  if (invite.status !== "pending") {
    return { ok: false, error: "invitation_not_pending" };
  }
  if (invite.acceptedAt) {
    return { ok: false, error: "invitation_already_used" };
  }
  if (Date.parse(invite.expiresAt) <= Date.parse(now)) {
    return { ok: false, error: "invitation_expired" };
  }
  return { ok: true };
}

/** Single-use: accepting a used invite fails. */
export function acceptInvitation(
  invite: AgencyTeamInvitation,
  now: string,
):
  | { ok: true; invite: AgencyTeamInvitation }
  | { ok: false; error: string } {
  const usable = invitationUsable(invite, now);
  if (!usable.ok) return usable;
  return {
    ok: true,
    invite: {
      ...invite,
      status: "accepted" as AgencyInvitationStatus,
      acceptedAt: now,
    },
  };
}

export function defaultInvitationExpiry(now: Date, days = 7): string {
  const d = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return d.toISOString();
}
