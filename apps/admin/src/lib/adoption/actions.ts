"use server";

import { revalidatePath } from "next/cache";
import type { TourStatus } from "@growexa/adoption";
import { createAdminSupabase, adminSupabaseReady } from "../supabase";
import { requireAdminSession } from "../session";

export async function markAdminWelcomeSeenAction() {
  await requireAdminSession("admin:access");
  if (!adminSupabaseReady()) return { ok: false as const };
  const supabase = await createAdminSupabase();
  const { error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "admin",
    p_welcome_seen: true,
  });
  if (error) return { ok: false as const };
  revalidatePath("/admin");
  return { ok: true as const };
}

export async function updateAdminTourProgressAction(input: {
  status: TourStatus;
  stepIndex: number;
}) {
  await requireAdminSession("admin:access");
  if (!adminSupabaseReady()) return { ok: false as const };
  const supabase = await createAdminSupabase();
  const { error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "admin",
    p_tour_status: input.status,
    p_tour_step_index: Math.max(0, input.stepIndex),
  });
  if (error) return { ok: false as const };
  revalidatePath("/admin");
  return { ok: true as const };
}

export async function recordAdminVisitFlagsAction(flags: Record<string, boolean>) {
  await requireAdminSession("admin:access");
  if (!adminSupabaseReady()) return { ok: false as const };
  const supabase = await createAdminSupabase();
  const { error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "admin",
    p_visit_flags: flags,
  });
  if (error) return { ok: false as const };
  return { ok: true as const };
}

export async function submitAdminFeedbackAction(formData: FormData) {
  const session = await requireAdminSession("admin:access");
  if (!adminSupabaseReady()) return { ok: false as const, error: "unavailable" };
  const message = String(formData.get("message") ?? "").trim();
  if (message.length < 1 || message.length > 4000) {
    return { ok: false as const, error: "invalid_message" };
  }
  const supabase = await createAdminSupabase();
  const { error } = await supabase.from("customer_feedback").insert({
    user_id: session.userId,
    organization_id: null,
    surface: "admin",
    category: String(formData.get("category") ?? "general"),
    message,
    rating: null,
    consent_contact: formData.get("consent_contact") === "on",
    consent_case_study: false,
  });
  if (error) return { ok: false as const, error: "save_failed" };
  await supabase.rpc("upsert_adoption_progress", {
    p_surface: "admin",
    p_visit_flags: { feedback: true, help: true },
  });
  revalidatePath("/admin/help");
  return { ok: true as const };
}
