/** Map Postgres / RPC exception text to safe UI error codes for branding. */
export function mapBrandingRpcError(message: string): string {
  const m = message.toLowerCase();
  // Specific codes before generic "forbidden" (e.g. remote_logo_forbidden).
  if (m.includes("invalid_logo_path")) return "invalid_logo_path";
  if (m.includes("remote_logo_forbidden")) return "remote_logo_forbidden";
  if (m.includes("invalid_primary_color")) return "invalid_primary_color";
  if (m.includes("invalid_accent_color")) return "invalid_accent_color";
  if (m.includes("invalid_disclosure")) return "invalid_disclosure";
  if (m.includes("disclosure_must_mention_growexa")) {
    return "disclosure_must_mention_growexa";
  }
  if (m.includes("invalid_display_name")) return "invalid_display_name";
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
