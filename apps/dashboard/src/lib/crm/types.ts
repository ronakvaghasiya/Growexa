import type { LeadStatus } from "./lead-status";

export type LeadRow = {
  id: string;
  organization_id: string;
  owner_user_id: string | null;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  source: string | null;
  status: LeadStatus;
  notes: string | null;
  next_action: string | null;
  next_action_due_at: string | null;
  consent_at: string | null;
  consent_source: string | null;
  external_id: string | null;
  score: number | null;
  score_breakdown: Record<string, unknown>;
  ai_qualification: Record<string, unknown> | null;
  ai_qualification_override: string | null;
  contacted_at: string | null;
  email_suppressed: boolean;
  created_at: string;
  updated_at: string;
};

export type LeadActivityRow = {
  id: string;
  organization_id: string;
  lead_id: string;
  actor_user_id: string | null;
  event_type: string;
  body: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type LeadFollowUpRow = {
  id: string;
  organization_id: string;
  lead_id: string;
  assignee_user_id: string | null;
  created_by: string | null;
  title: string;
  due_at: string;
  timezone: string;
  status: "pending" | "due" | "completed" | "cancelled" | "overdue";
  completed_at: string | null;
  reminder_key: string;
  reminder_attempts: number;
  last_reminded_at: string | null;
  created_at: string;
  updated_at: string;
};

export type OrgMemberOption = {
  userId: string;
  displayName: string | null;
  email: string | null;
  role: string;
};
