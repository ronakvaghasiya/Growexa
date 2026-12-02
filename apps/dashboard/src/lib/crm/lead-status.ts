export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "won",
  "lost",
  "archived",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const PIPELINE_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "won",
  "lost",
] as const satisfies readonly LeadStatus[];

/** Valid stage transitions for Lead CRM pipeline (archived is terminal side-path). */
const TRANSITIONS: Record<LeadStatus, ReadonlySet<LeadStatus>> = {
  new: new Set(["contacted", "qualified", "lost", "archived"]),
  contacted: new Set(["qualified", "won", "lost", "archived", "new"]),
  qualified: new Set(["won", "lost", "contacted", "archived"]),
  won: new Set(["archived", "qualified"]),
  lost: new Set(["archived", "contacted", "new"]),
  archived: new Set(["new"]),
};

export function isLeadStatus(value: string): value is LeadStatus {
  return (LEAD_STATUSES as readonly string[]).includes(value);
}

export function canTransitionLeadStatus(from: LeadStatus, to: LeadStatus): boolean {
  if (from === to) return true;
  return TRANSITIONS[from].has(to);
}

export function leadStatusLabel(status: LeadStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function leadStatusBadgeVariant(
  status: LeadStatus,
): "muted" | "info" | "brand" | "success" | "danger" {
  switch (status) {
    case "new":
      return "muted";
    case "contacted":
      return "info";
    case "qualified":
      return "brand";
    case "won":
      return "success";
    case "lost":
    case "archived":
      return "danger";
  }
}
