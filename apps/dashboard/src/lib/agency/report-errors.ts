/** Map Postgres / RPC exception text to safe UI error codes for reports. */
export function mapReportRpcError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("forbidden") || m.includes("42501") || m.includes("not_agency")) {
    return "forbidden";
  }
  if (m.includes("not_authenticated")) return "forbidden";
  if (m.includes("link_inactive")) return "link_inactive";
  if (m.includes("same_organization")) return "same_organization";
  if (m.includes("invalid_title")) return "invalid_title";
  if (m.includes("invalid_source")) return "invalid_source";
  if (m.includes("invalid_metrics")) return "invalid_metrics";
  if (m.includes("invalid_period")) return "invalid_period";
  if (m.includes("invalid_transition")) return "invalid_transition";
  if (m.includes("invalid_status")) return "invalid_status";
  if (m.includes("invalid_input")) return "invalid_input";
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
