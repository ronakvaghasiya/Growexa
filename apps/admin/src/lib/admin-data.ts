import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type OrgRow = {
  id: string;
  name: string;
  slug: string;
  org_type: string;
  status: string | null;
  created_at: string;
  lead_count?: number;
};

export type ProfileRow = {
  id: string;
  display_name: string | null;
  onboarding_completed_at: string | null;
};

export type MembershipRow = {
  id: string;
  organization_id: string;
  user_id: string;
  role: string;
  status: string;
  organizations?: { id: string; name: string; org_type: string } | null;
};

export type AuditRow = {
  id: string;
  organization_id: string | null;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  outcome: string | null;
  created_at: string;
};

export type CreatorRow = {
  id: string;
  organization_id: string;
  display_name: string;
  handle: string | null;
  platform: string | null;
  created_at: string;
};

const PAGE_SIZE = 25;

export function pageSize() {
  return PAGE_SIZE;
}

export async function countOrgsByType(): Promise<Record<string, number>> {
  if (!adminSupabaseReady()) return {};
  const supabase = await createAdminSupabase();
  const { data } = await supabase.from("organizations").select("org_type");
  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    const t = String((row as { org_type: string }).org_type);
    counts[t] = (counts[t] ?? 0) + 1;
  }
  return counts;
}

export async function countActivePilots(): Promise<{ active: number; paused: number; disabled: number }> {
  if (!adminSupabaseReady()) return { active: 0, paused: 0, disabled: 0 };
  const supabase = await createAdminSupabase();
  const { data } = await supabase.from("organizations").select("status");
  const out = { active: 0, paused: 0, disabled: 0 };
  for (const row of data ?? []) {
    const s = String((row as { status?: string }).status ?? "active");
    if (s === "paused") out.paused += 1;
    else if (s === "disabled") out.disabled += 1;
    else out.active += 1;
  }
  return out;
}

export async function countProfiles(): Promise<number> {
  if (!adminSupabaseReady()) return 0;
  const supabase = await createAdminSupabase();
  const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true });
  return count ?? 0;
}

export async function listOrganizations(opts: {
  orgType?: string;
  q?: string;
  page?: number;
}): Promise<{ rows: OrgRow[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const supabase = await createAdminSupabase();
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("organizations")
    .select("id, name, slug, org_type, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (opts.orgType) query = query.eq("org_type", opts.orgType);
  if (opts.q) query = query.or(`name.ilike.%${opts.q}%,slug.ilike.%${opts.q}%`);

  const { data, count, error } = await query;
  if (error) return { rows: [], total: 0 };

  const rows = (data ?? []) as OrgRow[];
  const withCounts = await Promise.all(
    rows.map(async (row) => {
      const { count: leadCount } = await supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", row.id);
      return { ...row, lead_count: leadCount ?? 0 };
    }),
  );

  return { rows: withCounts, total: count ?? withCounts.length };
}

export async function getOrganization(id: string): Promise<OrgRow | null> {
  if (!adminSupabaseReady()) return null;
  const supabase = await createAdminSupabase();
  const { data } = await supabase
    .from("organizations")
    .select("id, name, slug, org_type, status, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const { count } = await supabase
    .from("leads")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", id);
  return { ...(data as OrgRow), lead_count: count ?? 0 };
}

export async function listOrgMemberships(organizationId: string): Promise<MembershipRow[]> {
  if (!adminSupabaseReady()) return [];
  const supabase = await createAdminSupabase();
  const { data } = await supabase
    .from("organization_memberships")
    .select("id, organization_id, user_id, role, status")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });
  return (data ?? []) as MembershipRow[];
}

export async function searchUsers(opts: {
  q?: string;
  page?: number;
}): Promise<{ rows: ProfileRow[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const supabase = await createAdminSupabase();
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("profiles")
    .select("id, display_name, onboarding_completed_at", { count: "exact" })
    .order("display_name", { ascending: true, nullsFirst: false })
    .range(from, to);

  if (opts.q) query = query.ilike("display_name", `%${opts.q}%`);

  const { data, count, error } = await query;
  if (error) return { rows: [], total: 0 };
  return { rows: (data ?? []) as ProfileRow[], total: count ?? 0 };
}

export async function getUserDetail(userId: string): Promise<{
  profile: ProfileRow | null;
  memberships: MembershipRow[];
  isPlatformAdmin: boolean;
}> {
  if (!adminSupabaseReady()) return { profile: null, memberships: [], isPlatformAdmin: false };
  const supabase = await createAdminSupabase();
  const [{ data: profile }, { data: memberships }, { data: admin }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, onboarding_completed_at").eq("id", userId).maybeSingle(),
    supabase
      .from("organization_memberships")
      .select("id, organization_id, user_id, role, status, organizations(id, name, org_type)")
      .eq("user_id", userId),
    supabase.from("platform_admins").select("user_id").eq("user_id", userId).is("revoked_at", null).maybeSingle(),
  ]);

  return {
    profile: (profile as ProfileRow | null) ?? null,
    memberships: (memberships ?? []) as unknown as MembershipRow[],
    isPlatformAdmin: Boolean(admin?.user_id),
  };
}

export async function listAuditLogs(opts: {
  action?: string;
  actor?: string;
  page?: number;
}): Promise<{ rows: AuditRow[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const supabase = await createAdminSupabase();
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("audit_logs")
    .select("id, organization_id, actor_user_id, action, entity_type, entity_id, metadata, outcome, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (opts.action) query = query.ilike("action", `%${opts.action}%`);
  if (opts.actor) query = query.eq("actor_user_id", opts.actor);

  const { data, count, error } = await query;
  if (error) return { rows: [], total: 0 };
  return { rows: (data ?? []) as AuditRow[], total: count ?? 0 };
}

export async function listCreators(opts: { page?: number; q?: string }): Promise<{ rows: CreatorRow[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const supabase = await createAdminSupabase();
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("creators")
    .select("id, organization_id, display_name, handle, platform, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (opts.q) query = query.ilike("display_name", `%${opts.q}%`);

  const { data, count, error } = await query;
  if (error) return { rows: [], total: 0 };
  return { rows: (data ?? []) as CreatorRow[], total: count ?? 0 };
}

export async function listFeatureFlags(): Promise<
  { key: string; enabled: boolean; description: string | null; version: number; updated_at: string }[]
> {
  if (!adminSupabaseReady()) return [];
  const supabase = await createAdminSupabase();
  const { data, error } = await supabase
    .from("platform_feature_flags")
    .select("key, enabled, description, version, updated_at")
    .order("key");
  if (error) return [];
  return (data ?? []) as {
    key: string;
    enabled: boolean;
    description: string | null;
    version: number;
    updated_at: string;
  }[];
}

export async function listCampaigns(opts: {
  page?: number;
  q?: string;
  status?: string;
}): Promise<{
  rows: { id: string; organization_id: string; name: string; status: string; created_at: string }[];
  total: number;
}> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const supabase = await createAdminSupabase();
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  let query = supabase
    .from("campaigns")
    .select("id, organization_id, name, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (opts.q) query = query.ilike("name", `%${opts.q}%`);
  if (opts.status) query = query.eq("status", opts.status);
  const { data, count, error } = await query;
  if (error) return { rows: [], total: 0 };
  return {
    rows: (data ?? []) as {
      id: string;
      organization_id: string;
      name: string;
      status: string;
      created_at: string;
    }[],
    total: count ?? 0,
  };
}
