"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ADMIN_FEATURE_FLAGS } from "./feature-flags";
import { requireAdminSession } from "./session";
import { validateSettlementNote } from "./settlement-note-validate";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";

function fail(reason: string): never {
  redirect(`/admin/payouts?error=${encodeURIComponent(reason)}`);
}

/**
 * Append a settlement note. When paymentsProvider is off, kind is forced to
 * estimated — never claims Razorpay payout success or mutates ledger status.
 */
export async function adminCreateSettlementNoteAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:finance:write");
  if (!ADMIN_FEATURE_FLAGS.payoutsReadLive) fail("payouts_gated");
  if (!adminSupabaseReady()) fail("supabase_unconfigured");

  const forceEstimated = !ADMIN_FEATURE_FLAGS.paymentsProvider;
  const parsed = validateSettlementNote(
    {
      note: String(formData.get("note") ?? ""),
      kind: String(formData.get("kind") ?? "estimated"),
      organizationId: String(formData.get("organization_id") ?? ""),
      earningsLedgerId: String(formData.get("earnings_ledger_id") ?? ""),
      campaignSettlementId: String(formData.get("campaign_settlement_id") ?? ""),
      amountMinor: String(formData.get("amount_minor") ?? ""),
    },
    { forceEstimated },
  );
  if (!parsed.ok) fail(parsed.error);

  const supabase = await createAdminSupabase();
  const { error } = await supabase.rpc("admin_create_settlement_note", {
    p_note: parsed.value.note,
    p_kind: parsed.value.kind,
    p_organization_id: parsed.value.organizationId,
    p_earnings_ledger_id: parsed.value.earningsLedgerId,
    p_campaign_settlement_id: parsed.value.campaignSettlementId,
    p_amount_minor: parsed.value.amountMinor,
  });

  if (error) fail("settlement_note_backend_unavailable");

  revalidatePath("/admin/payouts");
  redirect(`/admin/payouts?noted=1&kind=${parsed.value.kind}`);
}
