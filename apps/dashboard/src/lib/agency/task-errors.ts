/** Map Postgres / RPC exception text to safe UI error codes for tasks. */
export function mapTaskRpcError(message: string): string {
  const m = message.toLowerCase();
  if (
    m.includes("forbidden_assignee") ||
    m.includes("invalid_assignee")
  ) {
    return m.includes("forbidden_assignee") ? "forbidden_assignee" : "invalid_assignee";
  }
  if (m.includes("forbidden") || m.includes("42501") || m.includes("not_agency")) {
    return "forbidden";
  }
  if (m.includes("not_authenticated")) return "forbidden";
  if (m.includes("link_inactive")) return "link_inactive";
  if (m.includes("same_organization")) return "same_organization";
  if (m.includes("invalid_title")) return "invalid_title";
  if (m.includes("invalid_description")) return "invalid_description";
  if (m.includes("invalid_due_at") || m.includes("invalid due")) return "invalid_due_at";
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
