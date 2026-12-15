"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "./session";
import { createAdminSupabase, adminSupabaseReady } from "./supabase";

const DECISIONS = new Set(["published", "rejected"]);

export async function adminModerateReviewAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:creators:moderate");
  if (!adminSupabaseReady()) return;

  const reviewId = String(formData.get("review_id") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  if (!reviewId || !DECISIONS.has(decision)) return;

  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_moderate_marketplace_review", {
    p_review_id: reviewId,
    p_decision: decision,
    p_note: note.length > 0 ? note : null,
  });

  revalidatePath("/admin/moderation");
  revalidatePath(`/admin/moderation/${reviewId}`);
}
