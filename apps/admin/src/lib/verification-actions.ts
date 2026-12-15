"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "./session";
import { createAdminSupabase, adminSupabaseReady } from "./supabase";

const MARKETPLACE_DECISIONS = new Set(["in_review", "approved", "rejected"]);
const REGIONAL_DECISIONS = new Set(["in_review", "approved", "rejected", "revoked"]);

export async function adminReviewMarketplaceVerificationAction(
  formData: FormData,
): Promise<void> {
  await requireAdminSession("admin:verification:review");
  if (!adminSupabaseReady()) return;

  const requestId = String(formData.get("request_id") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();
  const rejectionReason = String(formData.get("rejection_reason") ?? "").trim();
  if (!requestId || !MARKETPLACE_DECISIONS.has(decision)) return;
  if (decision === "rejected" && rejectionReason.length < 1) return;

  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_review_marketplace_verification", {
    p_request_id: requestId,
    p_decision: decision,
    p_rejection_reason: decision === "rejected" ? rejectionReason : null,
  });

  revalidatePath("/admin/verification");
  revalidatePath(`/admin/verification/marketplace/${requestId}`);
}

export async function adminReviewRegionalVerificationAction(
  formData: FormData,
): Promise<void> {
  await requireAdminSession("admin:verification:review");
  if (!adminSupabaseReady()) return;

  const requestId = String(formData.get("request_id") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();
  const rejectionReason = String(formData.get("rejection_reason") ?? "").trim();
  if (!requestId || !REGIONAL_DECISIONS.has(decision)) return;
  if (
    (decision === "rejected" || decision === "revoked") &&
    rejectionReason.length < 1
  ) {
    return;
  }

  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_review_regional_media_verification", {
    p_request_id: requestId,
    p_decision: decision,
    p_rejection_reason:
      decision === "rejected" || decision === "revoked" ? rejectionReason : null,
  });

  revalidatePath("/admin/verification");
  revalidatePath(`/admin/verification/regional/${requestId}`);
}
