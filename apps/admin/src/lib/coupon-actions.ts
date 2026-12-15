"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateCouponUpsert } from "./coupon-validate";
import { requireAdminSession } from "./session";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";

export async function adminUpsertCouponAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:billing:write");
  if (!adminSupabaseReady()) return;

  const parsed = validateCouponUpsert({
    id: String(formData.get("id") ?? ""),
    code: String(formData.get("code") ?? ""),
    discountType: String(formData.get("discount_type") ?? ""),
    percentOff: String(formData.get("percent_off") ?? ""),
    amountOffPaise: String(formData.get("amount_off_paise") ?? ""),
    currency: String(formData.get("currency") ?? "INR"),
    maxRedemptions: String(formData.get("max_redemptions") ?? ""),
    startsAt: String(formData.get("starts_at") ?? ""),
    endsAt: String(formData.get("ends_at") ?? ""),
    allowStacking: formData.get("allow_stacking") === "on",
    active: formData.get("active") !== "off",
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.ok) return;

  const supabase = await createAdminSupabase();
  const { data, error } = await supabase.rpc("admin_upsert_coupon", {
    p_id: parsed.value.id,
    p_code: parsed.value.code,
    p_discount_type: parsed.value.discountType,
    p_percent_off: parsed.value.percentOff,
    p_amount_off_paise: parsed.value.amountOffPaise,
    p_currency: parsed.value.currency,
    p_max_redemptions: parsed.value.maxRedemptions,
    p_starts_at: parsed.value.startsAt,
    p_ends_at: parsed.value.endsAt,
    p_allow_stacking: parsed.value.allowStacking,
    p_active: parsed.value.active,
    p_notes: parsed.value.notes,
  });

  if (error || !data) return;

  const id = String(data);
  revalidatePath("/admin/coupons");
  revalidatePath(`/admin/coupons/${id}`);
  redirect(`/admin/coupons/${id}`);
}

export async function adminSetCouponActiveAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:billing:write");
  if (!adminSupabaseReady()) return;

  const id = String(formData.get("id") ?? "").trim();
  const active = String(formData.get("active") ?? "") === "true";
  if (!id) return;

  const existing = await (await createAdminSupabase())
    .from("billing_coupons")
    .select(
      "code, discount_type, percent_off, amount_off_paise, currency, max_redemptions, starts_at, ends_at, allow_stacking, notes",
    )
    .eq("id", id)
    .maybeSingle();

  if (!existing.data) return;

  const row = existing.data;
  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_upsert_coupon", {
    p_id: id,
    p_code: row.code,
    p_discount_type: row.discount_type,
    p_percent_off: row.percent_off,
    p_amount_off_paise: row.amount_off_paise,
    p_currency: row.currency,
    p_max_redemptions: row.max_redemptions,
    p_starts_at: row.starts_at,
    p_ends_at: row.ends_at,
    p_allow_stacking: row.allow_stacking,
    p_active: active,
    p_notes: row.notes,
  });

  revalidatePath("/admin/coupons");
  revalidatePath(`/admin/coupons/${id}`);
}
