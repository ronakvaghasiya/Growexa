"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateAiCreditGrant } from "./ai-credit-validate";
import { ADMIN_FEATURE_FLAGS } from "./feature-flags";
import { requireAdminSession } from "./session";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";

function fail(reason: string): never {
  redirect(`/admin/ai-credits?error=${encodeURIComponent(reason)}`);
}

/**
 * Manual ledger grant via ai_credit_grant RPC.
 * Labeled estimated/manual — never claims Razorpay or payment success.
 */
export async function adminGrantAiCreditsAction(formData: FormData): Promise<void> {
  const session = await requireAdminSession("admin:finance:write");
  if (!ADMIN_FEATURE_FLAGS.aiCreditsLive) fail("credits_gated");
  if (!adminSupabaseReady()) fail("supabase_unconfigured");

  const parsed = validateAiCreditGrant({
    organizationId: String(formData.get("organization_id") ?? ""),
    amount: String(formData.get("amount") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (!parsed.ok) fail(parsed.error);

  const kind = String(formData.get("kind") ?? "manual").trim();
  const label = kind === "estimated" ? "estimated" : "manual";
  const noteSlug = parsed.value.note
    ? parsed.value.note.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 40)
    : "none";
  const idempotencyKey = `${label}:${parsed.value.organizationId}:${parsed.value.amount}:${noteSlug}:${Date.now()}`;

  const supabase = await createAdminSupabase();
  const { data, error } = await supabase.rpc("ai_credit_grant", {
    p_organization_id: parsed.value.organizationId,
    p_amount: parsed.value.amount,
    p_idempotency_key: idempotencyKey,
    p_actor: session.userId,
  });

  if (error) fail("credits_backend_unavailable");
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.ok) fail(String(row?.error_code ?? "grant_failed"));

  revalidatePath("/admin/ai-credits");
  redirect(`/admin/ai-credits?granted=1&kind=${label}`);
}
