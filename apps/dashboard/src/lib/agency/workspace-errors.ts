/** Map Postgres / RPC exception text to safe UI error codes for workspace settings. */
export function mapWorkspaceSettingsRpcError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid_display_name")) return "invalid_display_name";
  if (m.includes("invalid_timezone")) return "invalid_timezone";
  if (m.includes("invalid_notes")) return "invalid_notes";
  if (m.includes("invalid_input")) return "invalid_input";
  if (
    m.includes("agency_not_found") ||
    m.includes("not_found") ||
    m.includes("p0002")
  ) {
    return "not_found";
  }
  if (
    m.includes("not_authenticated") ||
    m.includes("forbidden") ||
    m.includes("42501") ||
    m.includes("not_agency")
  ) {
    return "forbidden";
  }
  return "update_failed";
}
