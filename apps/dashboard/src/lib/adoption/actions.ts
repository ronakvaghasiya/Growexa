"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { TourStatus } from "@growexa/adoption";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { tryLoadDashboardWorkspace } from "../workspace";

async function requireOrg() {
  const workspace = await tryLoadDashboardWorkspace();
  if (!workspace) return null;
  return workspace;
}

export async function markWelcomeSeenAction() {
  const workspace = await requireOrg();
  if (!workspace || !dashboardSupabaseReady()) return { ok: false as const, error: "unavailable" };
  const supabase = await createDashboardSupabase();
  const { error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "dashboard",
    p_organization_id: workspace.active.organizationId,
    p_welcome_seen: true,
  });
  if (error) return { ok: false as const, error: "save_failed" };
  revalidatePath("/app");
  return { ok: true as const };
}

export async function updateTourProgressAction(input: {
  status: TourStatus;
  stepIndex: number;
}) {
  const workspace = await requireOrg();
  if (!workspace || !dashboardSupabaseReady()) return { ok: false as const, error: "unavailable" };
  const supabase = await createDashboardSupabase();
  const { error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "dashboard",
    p_organization_id: workspace.active.organizationId,
    p_tour_status: input.status,
    p_tour_step_index: Math.max(0, input.stepIndex),
  });
  if (error) return { ok: false as const, error: "save_failed" };
  revalidatePath("/app");
  return { ok: true as const };
}

export async function dismissChecklistAction() {
  const workspace = await requireOrg();
  if (!workspace || !dashboardSupabaseReady()) return { ok: false as const, error: "unavailable" };
  const supabase = await createDashboardSupabase();
  const { error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "dashboard",
    p_organization_id: workspace.active.organizationId,
    p_checklist_dismissed: true,
  });
  if (error) return { ok: false as const, error: "save_failed" };
  revalidatePath("/app");
  return { ok: true as const };
}

export async function recordVisitFlagsAction(flags: Record<string, boolean>) {
  const workspace = await requireOrg();
  if (!workspace || !dashboardSupabaseReady()) return { ok: false as const, error: "unavailable" };
  const supabase = await createDashboardSupabase();
  const { error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "dashboard",
    p_organization_id: workspace.active.organizationId,
    p_visit_flags: flags,
  });
  if (error) return { ok: false as const, error: "save_failed" };
  return { ok: true as const };
}

export async function submitFeedbackAction(formData: FormData) {
  const workspace = await requireOrg();
  if (!workspace || !dashboardSupabaseReady()) {
    return { ok: false as const, error: "unavailable" };
  }
  const message = String(formData.get("message") ?? "").trim();
  const category = String(formData.get("category") ?? "general").trim() || "general";
  const ratingRaw = String(formData.get("rating") ?? "").trim();
  const rating = ratingRaw ? Number(ratingRaw) : null;
  const consentContact = formData.get("consent_contact") === "on";
  const consentCaseStudy = formData.get("consent_case_study") === "on";

  if (message.length < 1 || message.length > 4000) {
    return { ok: false as const, error: "invalid_message" };
  }
  if (rating != null && (Number.isNaN(rating) || rating < 1 || rating > 5)) {
    return { ok: false as const, error: "invalid_rating" };
  }

  const supabase = await createDashboardSupabase();
  const { error } = await supabase.from("customer_feedback").insert({
    user_id: workspace.userId,
    organization_id: workspace.active.organizationId,
    surface: "dashboard",
    category,
    message,
    rating,
    consent_contact: consentContact,
    consent_case_study: consentCaseStudy,
  });
  if (error) return { ok: false as const, error: "save_failed" };

  await supabase.rpc("upsert_adoption_progress", {
    p_surface: "dashboard",
    p_organization_id: workspace.active.organizationId,
    p_visit_flags: { feedback: true, help: true },
  });

  revalidatePath("/app/help");
  return { ok: true as const };
}

/** Progressive-enhancement form action — works before client hydration. */
export async function submitFeedbackFormAction(formData: FormData) {
  const result = await submitFeedbackAction(formData);
  if (!result.ok) {
    redirect(`/app/help?tab=feedback&error=${encodeURIComponent(result.error)}`);
  }
  redirect("/app/help?tab=feedback&submitted=1");
}

export async function askHelpAssistantAction(formData: FormData): Promise<{
  ok: boolean;
  answer?: string;
  gated?: boolean;
  error?: string;
  sources?: string[];
}> {
  const workspace = await requireOrg();
  if (!workspace) return { ok: false, error: "unavailable" };

  const question = String(formData.get("question") ?? "").trim();
  if (question.length < 2 || question.length > 1000) {
    return { ok: false, error: "invalid_question" };
  }

  const { AI_HELP_SYSTEM_PROMPT, buildHelpContextForAi, searchHelpArticles } = await import(
    "@growexa/adoption"
  );
  const sources = searchHelpArticles(question, { limit: 4 }).map((h) => h.id);
  const context = buildHelpContextForAi(question);

  const { isOpenAiConfigured, structuredChat } = await import("../ai/openai");
  if (!isOpenAiConfigured()) {
    return {
      ok: true,
      gated: true,
      answer:
        "AI help is unavailable — the AI provider is not configured in this environment. Use Help Centre search below; answers are limited to published documentation.",
      sources,
    };
  }

  const result = await structuredChat(
    {
      system: `${AI_HELP_SYSTEM_PROMPT}\nRespond with JSON only: {"answer":"..."}.\n\n## Sources\n${context}`,
      user: question,
      maxOutputTokens: 400,
      temperature: 0.2,
    },
    (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const answer = (raw as { answer?: unknown }).answer;
      if (typeof answer !== "string" || !answer.trim()) return null;
      return { answer: answer.trim() };
    },
  );

  if (!result.ok) {
    // Fallback: return top doc excerpts without fabricating an AI answer
    const { searchHelpArticles: search } = await import("@growexa/adoption");
    const hits = search(question, { limit: 2 });
    if (hits.length > 0) {
      return {
        ok: true,
        gated: result.gated,
        answer: hits.map((h) => `**${h.title}** — ${h.summary}`).join("\n\n"),
        sources,
      };
    }
    return {
      ok: false,
      gated: result.gated,
      error: result.errorCode === "missing_key" ? "ai_unavailable" : "provider_error",
      sources,
    };
  }

  await recordVisitFlagsAction({ help: true });
  return { ok: true, answer: result.data.answer, sources };
}
