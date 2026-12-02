/** Map Postgres / RPC exception text to safe UI error codes. */
export function mapRpcError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("forbidden") || m.includes("42501") || m.includes("not_agency")) {
    return "forbidden";
  }
  if (m.includes("not_authenticated")) return "forbidden";
  if (m.includes("duplicate_client") || m.includes("23505")) return "duplicate_client";
  if (m.includes("same_organization")) return "same_organization";
  if (m.includes("invalid_display_name")) return "invalid_display_name";
  if (m.includes("invalid_input")) return "invalid_input";
  if (m.includes("client_limit")) return "client_limit";
  if (m.includes("client_not_found") || m.includes("agency_not_found")) return "not_found";
  if (m.includes("already_revoked")) return "already_revoked";
  if (m.includes("not_found") || m.includes("p0002")) return "not_found";
  return "create_failed";
}
