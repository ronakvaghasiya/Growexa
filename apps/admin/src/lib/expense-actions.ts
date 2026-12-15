"use server";

import { revalidatePath } from "next/cache";
import { validateExpenseCreate } from "./expense-validate";
import { requireAdminSession } from "./session";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";

export async function adminCreateExpenseAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:finance:write");
  if (!adminSupabaseReady()) return;

  const parsed = validateExpenseCreate({
    category: String(formData.get("category") ?? ""),
    description: String(formData.get("description") ?? ""),
    amountPaise: String(formData.get("amount_paise") ?? ""),
    currency: String(formData.get("currency") ?? "INR"),
    incurredOn: String(formData.get("incurred_on") ?? ""),
    kind: String(formData.get("kind") ?? "actual"),
    reference: String(formData.get("reference") ?? ""),
  });
  if (!parsed.ok) return;

  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_create_expense", {
    p_category: parsed.value.category,
    p_description: parsed.value.description,
    p_amount_paise: parsed.value.amountPaise,
    p_currency: parsed.value.currency,
    p_incurred_on: parsed.value.incurredOn,
    p_kind: parsed.value.kind,
    p_reference: parsed.value.reference,
  });

  revalidatePath("/admin/expenses");
}

export async function adminVoidExpenseAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:finance:write");
  if (!adminSupabaseReady()) return;

  const id = String(formData.get("id") ?? "").trim();
  const reason = String(formData.get("void_reason") ?? "").trim();
  if (!id || reason.length < 1) return;

  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_void_expense", {
    p_id: id,
    p_reason: reason,
  });

  revalidatePath("/admin/expenses");
}
