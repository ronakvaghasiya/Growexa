/**
 * Campaigns Supabase repository — org-scoped list + draft create.
 */
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { getCampaignGates, listCampaigns } from "./service";
import type { CampaignListPage, CampaignLifecycleStatus, CampaignSummary, CampaignWizardStep } from "./types";
import type { WizardDraftInput } from "./wizard";
import { validateWizardDraft } from "./wizard";

type CampaignRow = {
  id: string;
  organization_id: string;
  name: string;
  lifecycle_status: CampaignLifecycleStatus;
  wizard_step: CampaignWizardStep;
  objective: string | null;
  audience_summary: string | null;
  channels: string[] | null;
  budget_total_minor: number | null;
  currency: string;
  timezone: string;
  accepting_applications: boolean;
  starts_at: string | null;
  ends_at: string | null;
  published_at: string | null;
};

function toSummary(row: CampaignRow): CampaignSummary {
  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    lifecycleStatus: row.lifecycle_status,
    wizardStep: row.wizard_step,
    objective: row.objective,
    audienceSummary: row.audience_summary,
    channels: row.channels ?? [],
    budgetTotalMinor: row.budget_total_minor,
    currency: "INR",
    timezone: row.timezone || "Asia/Kolkata",
    acceptingApplications: row.accepting_applications,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    publishedAt: row.published_at,
  };
}

export async function fetchOrgCampaigns(input: {
  organizationId: string;
  page?: number;
  pageSize?: number;
}): Promise<CampaignListPage> {
  const gates = getCampaignGates();
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20));

  if (!gates.listReadAllowed) {
    return listCampaigns({ organizationId: input.organizationId, page, pageSize, campaigns: [] });
  }

  if (!dashboardSupabaseReady()) {
    return listCampaigns({ organizationId: input.organizationId, page, pageSize, campaigns: [] });
  }

  const supabase = await createDashboardSupabase();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await supabase
    .from("campaigns")
    .select(
      "id, organization_id, name, lifecycle_status, wizard_step, objective, audience_summary, channels, budget_total_minor, currency, timezone, accepting_applications, starts_at, ends_at, published_at",
      { count: "exact" },
    )
    .eq("organization_id", input.organizationId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return { items: [], page, pageSize, total: 0, emptyReason: "none" };
  }

  const items = ((data ?? []) as CampaignRow[]).map(toSummary);
  const total = count ?? 0;
  return {
    items,
    page,
    pageSize,
    total,
    emptyReason: total === 0 ? "none" : null,
  };
}

export async function insertCampaignDraft(input: {
  organizationId: string;
  createdBy: string;
  draft: WizardDraftInput;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const gates = getCampaignGates();
  if (!gates.managementAllowed) return { ok: false, error: "campaigns_gated" };

  const validated = validateWizardDraft(input.draft);
  if (!validated.ok) return { ok: false, error: validated.error };

  if (!dashboardSupabaseReady()) return { ok: false, error: "supabase_unconfigured" };
  const supabase = await createDashboardSupabase();
  const v = validated.value;

  const { data, error } = await supabase
    .from("campaigns")
    .insert({
      organization_id: input.organizationId,
      name: v.name,
      status: "draft",
      lifecycle_status: "draft",
      wizard_step: v.wizardStep,
      objective: v.objective,
      audience_summary: v.audienceSummary,
      channels: v.channels,
      budget_total_minor: v.budgetTotalMinor,
      currency: "INR",
      timezone: v.timezone,
      starts_at: v.startsAt,
      ends_at: v.endsAt,
      created_by: input.createdBy,
      accepting_applications: false,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: "persist_failed" };
  return { ok: true, id: (data as { id: string }).id };
}
