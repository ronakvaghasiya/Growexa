"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { tryLoadDashboardWorkspace } from "../workspace";

export async function createSupportTicketAction(formData: FormData) {
  const workspace = await tryLoadDashboardWorkspace();
  if (!workspace || !dashboardSupabaseReady()) {
    return { ok: false as const, error: "unavailable" };
  }

  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const priorityRaw = String(formData.get("priority") ?? "normal").trim();
  const priority =
    priorityRaw === "low" || priorityRaw === "high" || priorityRaw === "normal"
      ? priorityRaw
      : "normal";

  if (subject.length < 1 || subject.length > 200) {
    return { ok: false as const, error: "invalid_subject" };
  }
  if (body.length < 1 || body.length > 8000) {
    return { ok: false as const, error: "invalid_body" };
  }

  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase.rpc("create_support_ticket", {
    p_organization_id: workspace.active.organizationId,
    p_subject: subject,
    p_body: body,
    p_priority: priority,
  });

  if (error || !data) {
    return { ok: false as const, error: "save_failed" };
  }

  revalidatePath("/app/help");
  return { ok: true as const, ticketId: data as string };
}

/**
 * Form-action entry for progressive enhancement (works before client hydration).
 * Redirects with success/error query — never loses tab=support via GET query pollution.
 */
export async function createSupportTicketFormAction(formData: FormData) {
  const result = await createSupportTicketAction(formData);
  if (!result.ok) {
    redirect(`/app/help?tab=support&error=${encodeURIComponent(result.error)}`);
  }
  redirect(
    `/app/help?tab=support&ticket=${encodeURIComponent(result.ticketId)}&submitted=1`,
  );
}

export async function replySupportTicketAction(formData: FormData) {
  const workspace = await tryLoadDashboardWorkspace();
  if (!workspace || !dashboardSupabaseReady()) {
    return { ok: false as const, error: "unavailable" };
  }

  const ticketId = String(formData.get("ticket_id") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!ticketId || body.length < 1 || body.length > 8000) {
    return { ok: false as const, error: "invalid_input" };
  }

  const supabase = await createDashboardSupabase();
  const { error } = await supabase.rpc("add_support_ticket_message", {
    p_ticket_id: ticketId,
    p_body: body,
    p_visibility: "customer",
  });

  if (error) return { ok: false as const, error: "save_failed" };
  revalidatePath("/app/help");
  return { ok: true as const };
}
