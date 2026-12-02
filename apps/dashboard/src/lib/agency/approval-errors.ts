/** Map Postgres / RPC exception text to safe UI error codes for approvals. */
export function mapApprovalRpcError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("forbidden") || m.includes("42501") || m.includes("not_agency")) {
    return "forbidden";
  }
  if (m.includes("not_authenticated")) return "forbidden";
  if (m.includes("link_inactive")) return "link_inactive";
  if (m.includes("same_organization")) return "same_organization";
  if (m.includes("invalid_title")) return "invalid_title";
  if (m.includes("invalid_asset_ref")) return "invalid_asset_ref";
  if (m.includes("invalid_reviewer")) return "invalid_reviewer";
  if (m.includes("invalid_decision")) return "invalid_decision";
  if (m.includes("invalid_note")) return "invalid_note";
  if (m.includes("invalid_input")) return "invalid_input";
  if (m.includes("not_pending")) return "not_pending";
  if (
    m.includes("agency_not_found") ||
    m.includes("client_not_found") ||
    m.includes("not_found") ||
    m.includes("p0002")
  ) {
    return "not_found";
  }
  return "create_failed";
}
