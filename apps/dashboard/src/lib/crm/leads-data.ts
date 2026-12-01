import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { aggregateLeadAnalytics, type LeadAnalytics } from "./analytics";
import { scoreLead } from "./lead-scoring";
import { isLeadStatus, type LeadStatus } from "./lead-status";
import type {
  LeadActivityRow,
  LeadFollowUpRow,
  LeadRow,
  OrgMemberOption,
} from "./types";

const PAGE_SIZE = 20;

export function leadPageSize() {
  return PAGE_SIZE;
}

export type ListLeadsInput = {
  organizationId: string;
  q?: string;
  status?: string;
  ownerUserId?: string;
  source?: string;
  page?: number;
};

export async function listLeads(input: ListLeadsInput): Promise<{
  rows: LeadRow[];
  total: number;
  available: boolean;
}> {
  if (!dashboardSupabaseReady()) {
    return { rows: [], total: 0, available: false };
  }

  const page = Math.max(1, input.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const supabase = await createDashboardSupabase();

  let query = supabase
    .from("leads")
    .select("*", { count: "exact" })
    .eq("organization_id", input.organizationId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (input.status && isLeadStatus(input.status)) {
    query = query.eq("status", input.status);
  }
  if (input.ownerUserId) {
    query = query.eq("owner_user_id", input.ownerUserId);
  }
  if (input.source) {
    query = query.eq("source", input.source);
  }
  if (input.q?.trim()) {
    const q = `%${input.q.trim()}%`;
    query = query.or(`full_name.ilike.${q},email.ilike.${q},phone.ilike.${q}`);
  }

  const { data, error, count } = await query;
  if (error) {
    return { rows: [], total: 0, available: false };
  }

  return {
    rows: (data ?? []) as LeadRow[],
    total: count ?? 0,
    available: true,
  };
}

export async function getLead(
  organizationId: string,
  leadId: string,
): Promise<LeadRow | null> {
  if (!dashboardSupabaseReady()) return null;
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("id", leadId)
    .maybeSingle();
  if (error || !data) return null;
  return data as LeadRow;
}

export async function listPipelineLeads(organizationId: string): Promise<{
  byStatus: Record<LeadStatus, LeadRow[]>;
  available: boolean;
}> {
  const empty = {
    new: [],
    contacted: [],
    qualified: [],
    won: [],
    lost: [],
    archived: [],
  } as Record<LeadStatus, LeadRow[]>;

  if (!dashboardSupabaseReady()) {
    return { byStatus: empty, available: false };
  }

  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("organization_id", organizationId)
    .neq("status", "archived")
    .order("updated_at", { ascending: false })
    .limit(500);

  if (error) return { byStatus: empty, available: false };

  const byStatus = { ...empty };
  for (const row of (data ?? []) as LeadRow[]) {
    if (!byStatus[row.status]) byStatus[row.status] = [];
    byStatus[row.status].push(row);
  }
  return { byStatus, available: true };
}

export async function listLeadActivities(
  organizationId: string,
  leadId: string,
  opts?: { page?: number; pageSize?: number },
): Promise<{ rows: LeadActivityRow[]; total: number }> {
  if (!dashboardSupabaseReady()) return { rows: [], total: 0 };
  const page = Math.max(1, opts?.page ?? 1);
  const size = opts?.pageSize ?? 30;
  const from = (page - 1) * size;
  const to = from + size - 1;
  const supabase = await createDashboardSupabase();
  const { data, error, count } = await supabase
    .from("lead_activities")
    .select("*", { count: "exact" })
    .eq("organization_id", organizationId)
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) return { rows: [], total: 0 };
  return { rows: (data ?? []) as LeadActivityRow[], total: count ?? 0 };
}

export async function listFollowUps(organizationId: string): Promise<{
  rows: LeadFollowUpRow[];
  available: boolean;
}> {
  if (!dashboardSupabaseReady()) return { rows: [], available: false };
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("lead_follow_ups")
    .select("*")
    .eq("organization_id", organizationId)
    .in("status", ["pending", "due", "overdue"])
    .order("due_at", { ascending: true })
    .limit(200);

  if (error) return { rows: [], available: false };
  return { rows: (data ?? []) as LeadFollowUpRow[], available: true };
}

export async function listOrgMembers(organizationId: string): Promise<OrgMemberOption[]> {
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("organization_memberships")
    .select("user_id, role")
    .eq("organization_id", organizationId)
    .eq("status", "active");

  if (error || !data) return [];

  const userIds = data.map((row) => row.user_id as string);
  const { data: profiles } = userIds.length
    ? await supabase.from("profiles").select("id, display_name").in("id", userIds)
    : { data: [] as { id: string; display_name: string | null }[] };

  const nameById = new Map(
    (profiles ?? []).map((p) => [p.id as string, (p.display_name as string | null) ?? null]),
  );

  return data.map((row) => ({
    userId: row.user_id as string,
    displayName: nameById.get(row.user_id as string) ?? null,
    email: null,
    role: row.role as string,
  }));
}

export async function getLeadAnalytics(
  organizationId: string,
  range?: { from?: Date; to?: Date },
): Promise<{ analytics: LeadAnalytics; available: boolean }> {
  if (!dashboardSupabaseReady()) {
    return {
      analytics: {
        leadCount: 0,
        bySource: {},
        byStatus: {},
        conversionRate: null,
        medianFirstResponseHours: null,
      },
      available: false,
    };
  }

  const supabase = await createDashboardSupabase();
  let query = supabase
    .from("leads")
    .select("status, source, created_at, contacted_at")
    .eq("organization_id", organizationId);

  if (range?.from) query = query.gte("created_at", range.from.toISOString());
  if (range?.to) query = query.lte("created_at", range.to.toISOString());

  const { data, error } = await query.limit(5000);
  if (error || !data) {
    return {
      analytics: {
        leadCount: 0,
        bySource: {},
        byStatus: {},
        conversionRate: null,
        medianFirstResponseHours: null,
      },
      available: false,
    };
  }

  return {
    analytics: aggregateLeadAnalytics(data as Parameters<typeof aggregateLeadAnalytics>[0], range),
    available: true,
  };
}

export function computeScoreForLead(lead: Pick<
  LeadRow,
  | "status"
  | "email"
  | "phone"
  | "source"
  | "consent_at"
  | "next_action"
  | "notes"
  | "ai_qualification"
  | "ai_qualification_override"
>) {
  const override = lead.ai_qualification_override;
  const aiIntent =
    override === "high" || override === "medium" || override === "low" || override === "unknown"
      ? override
      : typeof lead.ai_qualification?.intent === "string"
        ? (lead.ai_qualification.intent as "high" | "medium" | "low" | "unknown")
        : null;

  return scoreLead({
    status: lead.status,
    hasEmail: Boolean(lead.email),
    hasPhone: Boolean(lead.phone),
    hasSource: Boolean(lead.source),
    hasConsent: Boolean(lead.consent_at),
    hasNextAction: Boolean(lead.next_action),
    notesLength: lead.notes?.length ?? 0,
    aiIntent,
  });
}
