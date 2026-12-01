import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { estimateUsageCost } from "../ai/cost-rates";
import { isOpenAiConfigured } from "../ai/openai";
import { buildCostMonitorSnapshot, type UsageRow } from "./cost-monitor";
import type { CreditAccount } from "./credits";
import { STUDIO_TOOLS, type StudioToolId } from "./tools";

export type CreditSnapshot =
  | { available: true; account: CreditAccount; openaiConfigured: boolean }
  | { available: false; reason: "supabase_unconfigured" | "credits_backend_unavailable"; openaiConfigured: boolean };

export type GenerationRow = {
  id: string;
  tool: string;
  language: string;
  prompt_summary: string | null;
  output_json: unknown;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  credit_cost: number;
  status: string;
  created_at: string;
  updated_at: string;
};

const HISTORY_PAGE_SIZE = 20;
const RETENTION_DAYS = 90;

export function studioHistoryPageSize() {
  return HISTORY_PAGE_SIZE;
}

export function studioRetentionDays() {
  return RETENTION_DAYS;
}

export async function getCreditSnapshot(organizationId: string): Promise<CreditSnapshot> {
  const openaiConfigured = isOpenAiConfigured();
  if (!dashboardSupabaseReady()) {
    return { available: false, reason: "supabase_unconfigured", openaiConfigured };
  }

  try {
    const supabase = await createDashboardSupabase();
    const { data, error } = await supabase
      .from("ai_credit_accounts")
      .select("organization_id, balance, reserved")
      .eq("organization_id", organizationId)
      .maybeSingle();

    if (error) {
      return { available: false, reason: "credits_backend_unavailable", openaiConfigured };
    }

    if (!data) {
      return {
        available: true,
        account: { organizationId, balance: 0, reserved: 0 },
        openaiConfigured,
      };
    }

    return {
      available: true,
      account: {
        organizationId: data.organization_id as string,
        balance: Number(data.balance) || 0,
        reserved: Number(data.reserved) || 0,
      },
      openaiConfigured,
    };
  } catch {
    return { available: false, reason: "credits_backend_unavailable", openaiConfigured };
  }
}

export async function listGenerations(input: {
  organizationId: string;
  page?: number;
  tool?: StudioToolId;
}): Promise<{ rows: GenerationRow[]; total: number; available: boolean }> {
  if (!dashboardSupabaseReady()) {
    return { rows: [], total: 0, available: false };
  }

  const page = Math.max(1, input.page ?? 1);
  const from = (page - 1) * HISTORY_PAGE_SIZE;
  const to = from + HISTORY_PAGE_SIZE - 1;
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  try {
    const supabase = await createDashboardSupabase();
    let query = supabase
      .from("ai_generations")
      .select(
        "id, tool, language, prompt_summary, output_json, model, input_tokens, output_tokens, credit_cost, status, created_at, updated_at",
        { count: "exact" },
      )
      .eq("organization_id", input.organizationId)
      .is("deleted_at", null)
      .gte("created_at", cutoff)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (input.tool) query = query.eq("tool", input.tool);

    const { data, error, count } = await query;
    if (error) return { rows: [], total: 0, available: false };
    return {
      rows: (data ?? []) as GenerationRow[],
      total: count ?? 0,
      available: true,
    };
  } catch {
    return { rows: [], total: 0, available: false };
  }
}

export async function getUsageMonitor(organizationId: string) {
  if (!dashboardSupabaseReady()) {
    return { available: false as const, reason: "supabase_unconfigured" as const };
  }

  try {
    const supabase = await createDashboardSupabase();
    const start = new Date();
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);

    const { data, error } = await supabase
      .from("ai_usage_events")
      .select("organization_id, feature, input_tokens, output_tokens, model, created_at")
      .eq("organization_id", organizationId)
      .gte("created_at", start.toISOString())
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      return { available: false as const, reason: "usage_backend_unavailable" as const };
    }

    const rows: UsageRow[] = (data ?? []).map((r) => ({
      organizationId: r.organization_id as string,
      feature: String(r.feature ?? "unknown"),
      inputTokens: Number(r.input_tokens) || 0,
      outputTokens: Number(r.output_tokens) || 0,
      model: (r.model as string | null) ?? null,
      createdAt: String(r.created_at),
    }));

    const snapshot = buildCostMonitorSnapshot(organizationId, rows);
    return { available: true as const, snapshot, estimateSample: estimateUsageCost(0, 0) };
  } catch {
    return { available: false as const, reason: "usage_backend_unavailable" as const };
  }
}

export function toolCatalogForUi() {
  return STUDIO_TOOLS.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    href: t.href,
    creditCost: t.creditCost,
  }));
}
