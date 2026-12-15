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

export async function countOnboardedProfiles(): Promise<number> {
  if (!adminSupabaseReady()) return 0;
  const supabase = await createAdminSupabase();
  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .not("onboarding_completed_at", "is", null);
  return count ?? 0;
}

export async function countOrganizations(): Promise<number> {
  if (!adminSupabaseReady()) return 0;
  const supabase = await createAdminSupabase();
  const { count } = await supabase.from("organizations").select("id", { count: "exact", head: true });
  return count ?? 0;
}

export async function countBillingSubscriptions(): Promise<number> {
  if (!adminSupabaseReady()) return 0;
  const supabase = await createAdminSupabase();
  const { count } = await supabase
    .from("billing_subscriptions")
    .select("id", { count: "exact", head: true });
  return count ?? 0;
}

/** Sum paid invoice totals — empty table → 0 (verified ₹0). */
export async function sumPaidInvoiceTotalMinor(): Promise<number> {
  if (!adminSupabaseReady()) return 0;
  const supabase = await createAdminSupabase();
  const { data } = await supabase
    .from("billing_invoices")
    .select("total_minor")
    .eq("status", "paid");
  let sum = 0;
  for (const row of data ?? []) {
    sum += Number((row as { total_minor: number }).total_minor) || 0;
  }
  return sum;
}

/** Marketplace platform fees from earnings ledger — empty → 0. */
export async function sumMarketplaceFeesMinor(): Promise<number> {
  if (!adminSupabaseReady()) return 0;
  const supabase = await createAdminSupabase();
  const { data } = await supabase.from("marketplace_earnings_ledger").select("fee_minor");
  let sum = 0;
  for (const row of data ?? []) {
    sum += Number((row as { fee_minor: number }).fee_minor) || 0;
  }
  return sum;
}

export async function listOrganizations(opts: {
  orgType?: string;
  status?: string;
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
  if (opts.status) query = query.eq("status", opts.status);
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

  // Prefer marketplace profiles (SCRUM-17); fall back to org roster creators table.
  let query = supabase
    .from("marketplace_creator_profiles")
    .select("id, organization_id, display_name, platforms, niche, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (opts.q) query = query.ilike("display_name", `%${opts.q}%`);

  const { data, count, error } = await query;
  if (!error && (count ?? 0) > 0) {
    const rows = ((data ?? []) as Array<{
      id: string;
      organization_id: string;
      display_name: string;
      platforms: string[] | null;
      niche: string | null;
      created_at: string;
    }>).map((row) => ({
      id: row.id,
      organization_id: row.organization_id,
      display_name: row.display_name,
      handle: row.niche,
      platform: (row.platforms ?? [])[0] ?? null,
      created_at: row.created_at,
    }));
    return { rows, total: count ?? 0 };
  }

  let roster = supabase
    .from("creators")
    .select("id, organization_id, display_name, handle, platform, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (opts.q) roster = roster.ilike("display_name", `%${opts.q}%`);
  const rosterResult = await roster;
  if (rosterResult.error) return { rows: [], total: 0 };
  return { rows: (rosterResult.data ?? []) as CreatorRow[], total: rosterResult.count ?? 0 };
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

export type RegionalMediaPageRow = {
  id: string;
  organization_id: string;
  display_name: string;
  handle: string;
  platform: string;
  status: string;
  ownership_verified: boolean;
  created_at: string;
};

/** Batch I — schema reads for regional_media_pages (not import / invent). */
export async function listRegionalMediaPages(opts: {
  page?: number;
  q?: string;
  status?: string;
}): Promise<{ rows: RegionalMediaPageRow[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const supabase = await createAdminSupabase();
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  let query = supabase
    .from("regional_media_pages")
    .select(
      "id, organization_id, display_name, handle, platform, status, ownership_verified, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);
  if (opts.q) {
    query = query.or(`display_name.ilike.%${opts.q}%,handle.ilike.%${opts.q}%`);
  }
  if (opts.status) query = query.eq("status", opts.status);
  const { data, count, error } = await query;
  if (error) return { rows: [], total: 0 };
  return { rows: (data ?? []) as RegionalMediaPageRow[], total: count ?? 0 };
}

export type AiCreditAccountRow = {
  organization_id: string;
  balance: number;
  reserved: number;
  updated_at: string;
};

export type AiCreditLedgerRow = {
  id: string;
  organization_id: string;
  tx_type: string;
  amount: number;
  created_at: string;
};

export type AiUsageEventRow = {
  id: string;
  organization_id: string;
  feature: string;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  status: string;
  created_at: string;
};

export type AutomationDispatchRow = {
  id: string;
  organization_id: string;
  workflow_key: string;
  status: string;
  attempt: number;
  created_at: string;
};

export type BillingPlanRow = {
  id: string;
  code: string;
  name: string;
  version: number;
  interval: string;
  amount_minor: number;
  currency: string;
  prices_approved: boolean;
  active: boolean;
};

export type BillingSubscriptionRow = {
  id: string;
  organization_id: string;
  plan_version_id: string;
  status: string;
  provider: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  created_at: string;
};

export type BillingPaymentEventRow = {
  id: string;
  organization_id: string | null;
  provider: string;
  event_type: string;
  status: string;
  created_at: string;
};

export type BillingRefundRow = {
  id: string;
  organization_id: string;
  invoice_id: string;
  amount_minor: number;
  currency: string;
  reason: string;
  status: string;
  created_at: string;
};

export type CommissionRuleRow = {
  id: string;
  organization_id: string | null;
  name: string;
  fee_bps: number;
  version: number;
  active: boolean;
  effective_from: string;
};

export type CommissionSnapshotRow = {
  id: string;
  campaign_id: string;
  organization_id: string;
  rule_version: number;
  fee_bps: number;
  base_amount_minor: number;
  fee_minor: number;
  currency: string;
  created_at: string;
};

export type SettlementRow = {
  id: string;
  campaign_id: string;
  organization_id: string;
  amount_minor: number;
  currency: string;
  status: string;
  provider_ref: string | null;
  confirmed_at: string | null;
  created_at: string;
};

export type EarningsLedgerRow = {
  id: string;
  organization_id: string;
  amount_minor: number;
  fee_minor: number;
  currency: string;
  status: string;
  provider_ref: string | null;
  settled_at: string | null;
  created_at: string;
};

export type SettlementNoteRow = {
  id: string;
  organization_id: string | null;
  earnings_ledger_id: string | null;
  campaign_settlement_id: string | null;
  kind: string;
  note: string;
  amount_minor: number | null;
  currency: string;
  created_at: string;
};

async function pagedSelect<T>(
  table: string,
  columns: string,
  opts: {
    page?: number;
    order?: { column: string; ascending?: boolean };
    eq?: Record<string, string | boolean | undefined>;
    ilike?: { column: string; value?: string };
  },
): Promise<{ rows: T[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const supabase = await createAdminSupabase();
  const page = Math.max(1, opts.page ?? 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  let query = supabase.from(table).select(columns, { count: "exact" }).range(from, to);
  if (opts.order) {
    query = query.order(opts.order.column, { ascending: opts.order.ascending ?? false });
  }
  for (const [col, val] of Object.entries(opts.eq ?? {})) {
    if (val === undefined || val === "") continue;
    query = query.eq(col, val);
  }
  if (opts.ilike?.value) {
    query = query.ilike(opts.ilike.column, `%${opts.ilike.value}%`);
  }
  const { data, count, error } = await query;
  if (error) return { rows: [], total: 0 };
  return { rows: (data ?? []) as unknown as T[], total: count ?? 0 };
}

function parseOptionalBool(raw: string | undefined): boolean | undefined {
  if (raw === "true") return true;
  if (raw === "false") return false;
  return undefined;
}

export function listAiCreditAccounts(opts: { page?: number; organizationId?: string } = {}) {
  return pagedSelect<AiCreditAccountRow>("ai_credit_accounts", "organization_id, balance, reserved, updated_at", {
    page: opts.page,
    order: { column: "updated_at", ascending: false },
    eq: { organization_id: opts.organizationId },
  });
}

export function listAiCreditLedger(
  opts: { page?: number; organizationId?: string; txType?: string } = {},
) {
  return pagedSelect<AiCreditLedgerRow>(
    "ai_credit_ledger",
    "id, organization_id, tx_type, amount, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: { organization_id: opts.organizationId, tx_type: opts.txType },
    },
  );
}

export function listAiUsageEvents(
  opts: { page?: number; feature?: string; organizationId?: string; status?: string } = {},
) {
  return pagedSelect<AiUsageEventRow>(
    "ai_usage_events",
    "id, organization_id, feature, model, input_tokens, output_tokens, status, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: {
        feature: opts.feature,
        organization_id: opts.organizationId,
        status: opts.status,
      },
    },
  );
}

export function listAutomationDispatches(
  opts: { page?: number; status?: string; workflowKey?: string } = {},
) {
  return pagedSelect<AutomationDispatchRow>(
    "automation_dispatches",
    "id, organization_id, workflow_key, status, attempt, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: { status: opts.status, workflow_key: opts.workflowKey },
    },
  );
}

export function listBillingPlans(
  opts: {
    page?: number;
    code?: string;
    pricesApproved?: string;
    active?: string;
  } = {},
) {
  return pagedSelect<BillingPlanRow>(
    "billing_plan_versions",
    "id, code, name, version, interval, amount_minor, currency, prices_approved, active",
    {
      page: opts.page,
      order: { column: "code", ascending: true },
      eq: {
        code: opts.code,
        prices_approved: parseOptionalBool(opts.pricesApproved),
        active: parseOptionalBool(opts.active),
      },
    },
  );
}

export function listBillingSubscriptions(
  opts: {
    page?: number;
    status?: string;
    provider?: string;
    organizationId?: string;
  } = {},
) {
  return pagedSelect<BillingSubscriptionRow>(
    "billing_subscriptions",
    "id, organization_id, plan_version_id, status, provider, current_period_end, cancel_at_period_end, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: {
        status: opts.status,
        provider: opts.provider,
        organization_id: opts.organizationId,
      },
    },
  );
}

export function listBillingPaymentEvents(
  opts: {
    page?: number;
    status?: string;
    provider?: string;
    eventType?: string;
    organizationId?: string;
  } = {},
) {
  return pagedSelect<BillingPaymentEventRow>(
    "billing_payment_events",
    "id, organization_id, provider, event_type, status, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: {
        status: opts.status,
        provider: opts.provider,
        event_type: opts.eventType,
        organization_id: opts.organizationId,
      },
    },
  );
}

export function listBillingRefunds(
  opts: { page?: number; status?: string; organizationId?: string } = {},
) {
  return pagedSelect<BillingRefundRow>(
    "billing_refunds",
    "id, organization_id, invoice_id, amount_minor, currency, reason, status, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: { status: opts.status, organization_id: opts.organizationId },
    },
  );
}

export function listCommissionRules(
  opts: { page?: number; organizationId?: string; active?: string; name?: string } = {},
) {
  return pagedSelect<CommissionRuleRow>(
    "campaign_commission_rules",
    "id, organization_id, name, fee_bps, version, active, effective_from",
    {
      page: opts.page,
      order: { column: "version", ascending: false },
      eq: {
        organization_id: opts.organizationId,
        active: parseOptionalBool(opts.active),
      },
      ilike: { column: "name", value: opts.name },
    },
  );
}

export function listCommissionSnapshots(
  opts: { page?: number; organizationId?: string; campaignId?: string } = {},
) {
  return pagedSelect<CommissionSnapshotRow>(
    "campaign_commission_snapshots",
    "id, campaign_id, organization_id, rule_version, fee_bps, base_amount_minor, fee_minor, currency, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: {
        organization_id: opts.organizationId,
        campaign_id: opts.campaignId,
      },
    },
  );
}

export function listCampaignSettlements(
  opts: { page?: number; status?: string; organizationId?: string; campaignId?: string } = {},
) {
  return pagedSelect<SettlementRow>(
    "campaign_settlements",
    "id, campaign_id, organization_id, amount_minor, currency, status, provider_ref, confirmed_at, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: {
        status: opts.status,
        organization_id: opts.organizationId,
        campaign_id: opts.campaignId,
      },
    },
  );
}

export function listMarketplaceEarnings(
  opts: { page?: number; status?: string; organizationId?: string } = {},
) {
  return pagedSelect<EarningsLedgerRow>(
    "marketplace_earnings_ledger",
    "id, organization_id, amount_minor, fee_minor, currency, status, provider_ref, settled_at, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: { status: opts.status, organization_id: opts.organizationId },
    },
  );
}

export function listSettlementNotes(
  opts: { page?: number; organizationId?: string; kind?: string } = {},
) {
  return pagedSelect<SettlementNoteRow>(
    "platform_settlement_notes",
    "id, organization_id, earnings_ledger_id, campaign_settlement_id, kind, note, amount_minor, currency, created_at",
    {
      page: opts.page,
      order: { column: "created_at", ascending: false },
      eq: { organization_id: opts.organizationId, kind: opts.kind },
    },
  );
}
