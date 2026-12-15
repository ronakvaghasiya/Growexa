import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type ExpenseRow = {
  id: string;
  category: string;
  description: string;
  amountPaise: number;
  currency: string;
  incurredOn: string;
  kind: string;
  reference: string;
  voidedAt: string | null;
  voidReason: string | null;
  createdAt: string;
};

export async function listExpenses(input: {
  q?: string;
  kind?: string;
  includeVoided?: boolean;
  page: number;
  pageSize?: number;
}): Promise<{ rows: ExpenseRow[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const pageSize = input.pageSize ?? 20;
  const from = Math.max(0, (input.page - 1) * pageSize);
  const supabase = await createAdminSupabase();

  let query = supabase
    .from("platform_expenses")
    .select(
      "id, category, description, amount_paise, currency, incurred_on, kind, reference, voided_at, void_reason, created_at",
      { count: "exact" },
    )
    .order("incurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (!input.includeVoided) query = query.is("voided_at", null);
  if (input.kind && input.kind !== "all") query = query.eq("kind", input.kind);
  if (input.q?.trim()) {
    query = query.or(
      `category.ilike.%${input.q.trim()}%,description.ilike.%${input.q.trim()}%,reference.ilike.%${input.q.trim()}%`,
    );
  }

  const { data, count, error } = await query;
  if (error || !data) return { rows: [], total: 0 };

  return {
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id as string,
      category: row.category as string,
      description: row.description as string,
      amountPaise: row.amount_paise as number,
      currency: row.currency as string,
      incurredOn: row.incurred_on as string,
      kind: row.kind as string,
      reference: row.reference as string,
      voidedAt: (row.voided_at as string | null) ?? null,
      voidReason: (row.void_reason as string | null) ?? null,
      createdAt: row.created_at as string,
    })),
  };
}
