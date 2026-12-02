/** Map Postgres / RPC exception text to safe UI error codes for team invites. */
export function mapInviteRpcError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("privilege_escalation")) return "privilege_escalation";
  if (m.includes("email_mismatch")) return "email_mismatch";
  if (m.includes("email_required")) return "email_required";
  if (m.includes("invitation_expired")) return "invitation_expired";
  if (m.includes("invalid_token")) return "invalid_token";
  if (m.includes("forbidden") || m.includes("42501") || m.includes("not_agency")) {
    return "forbidden";
  }
  if (m.includes("not_authenticated")) return "forbidden";
  if (m.includes("duplicate_invite") || m.includes("23505")) return "duplicate_invite";
  if (m.includes("invalid_email")) return "invalid_email";
  if (m.includes("invalid_expiry")) return "invalid_expiry";
  if (m.includes("invalid_token_hash")) return "invalid_input";
  if (m.includes("invalid_input") || m.includes("invalid_role")) return "invalid_input";
  if (m.includes("seat_limit")) return "seat_limit";
  if (m.includes("invitation_not_pending")) return "invitation_not_pending";
  if (
    m.includes("invitation_not_found") ||
    m.includes("agency_not_found") ||
    m.includes("not_found") ||
    m.includes("p0002")
  ) {
    return "not_found";
  }
  return "create_failed";
}
