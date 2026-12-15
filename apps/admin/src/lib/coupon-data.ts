import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type CouponRow = {
  id: string;
  code: string;
  discountType: string;
  percentOff: number | null;
  amountOffPaise: number | null;
  currency: string;
  maxRedemptions: number | null;
  redemptionCount: number;
  startsAt: string | null;
  endsAt: string | null;
  allowStacking: boolean;
  active: boolean;
  notes: string;
  updatedAt: string;
};

export async function listCoupons(input: {
  q?: string;
  active?: string;
  page: number;
  pageSize?: number;
}): Promise<{ rows: CouponRow[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const pageSize = input.pageSize ?? 20;
  const from = Math.max(0, (input.page - 1) * pageSize);
  const supabase = await createAdminSupabase();

  let query = supabase
    .from("billing_coupons")
    .select(
      "id, code, discount_type, percent_off, amount_off_paise, currency, max_redemptions, redemption_count, starts_at, ends_at, allow_stacking, active, notes, updated_at",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (input.active === "true") query = query.eq("active", true);
  if (input.active === "false") query = query.eq("active", false);
  if (input.q?.trim()) query = query.ilike("code", `%${input.q.trim()}%`);

  const { data, count, error } = await query;
  if (error || !data) return { rows: [], total: 0 };

  return {
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id as string,
      code: row.code as string,
      discountType: row.discount_type as string,
      percentOff: (row.percent_off as number | null) ?? null,
      amountOffPaise: (row.amount_off_paise as number | null) ?? null,
      currency: row.currency as string,
      maxRedemptions: (row.max_redemptions as number | null) ?? null,
      redemptionCount: row.redemption_count as number,
      startsAt: (row.starts_at as string | null) ?? null,
      endsAt: (row.ends_at as string | null) ?? null,
      allowStacking: Boolean(row.allow_stacking),
      active: Boolean(row.active),
      notes: row.notes as string,
      updatedAt: row.updated_at as string,
    })),
  };
}

export async function getCoupon(id: string): Promise<CouponRow | null> {
  if (!adminSupabaseReady()) return null;
  const supabase = await createAdminSupabase();
  const { data } = await supabase
    .from("billing_coupons")
    .select(
      "id, code, discount_type, percent_off, amount_off_paise, currency, max_redemptions, redemption_count, starts_at, ends_at, allow_stacking, active, notes, updated_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (!data) return null;
  return {
    id: data.id as string,
    code: data.code as string,
    discountType: data.discount_type as string,
    percentOff: (data.percent_off as number | null) ?? null,
    amountOffPaise: (data.amount_off_paise as number | null) ?? null,
    currency: data.currency as string,
    maxRedemptions: (data.max_redemptions as number | null) ?? null,
    redemptionCount: data.redemption_count as number,
    startsAt: (data.starts_at as string | null) ?? null,
    endsAt: (data.ends_at as string | null) ?? null,
    allowStacking: Boolean(data.allow_stacking),
    active: Boolean(data.active),
    notes: data.notes as string,
    updatedAt: data.updated_at as string,
  };
}
