"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "./session";
import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export async function adminReplySupportAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:support:write");
  if (!adminSupabaseReady()) return;

  const ticketId = String(formData.get("ticket_id") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const visibilityRaw = String(formData.get("visibility") ?? "customer").trim();
  const visibility = visibilityRaw === "internal" ? "internal" : "customer";

  if (!ticketId || body.length < 1 || body.length > 8000) return;

  const supabase = await createAdminSupabase();
  await supabase.rpc("add_support_ticket_message", {
    p_ticket_id: ticketId,
    p_body: body,
    p_visibility: visibility,
  });

  revalidatePath("/admin/support");
  revalidatePath(`/admin/support/${ticketId}`);
}

export async function adminSetSupportStatusAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:support:write");
  if (!adminSupabaseReady()) return;

  const ticketId = String(formData.get("ticket_id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const allowed = new Set(["open", "pending", "resolved", "closed"]);
  if (!ticketId || !allowed.has(status)) return;

  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_set_support_ticket_status", {
    p_ticket_id: ticketId,
    p_status: status,
  });

  revalidatePath("/admin/support");
  revalidatePath(`/admin/support/${ticketId}`);
}

export async function adminAssignSupportAction(formData: FormData): Promise<void> {
  const session = await requireAdminSession("admin:support:write");
  if (!adminSupabaseReady()) return;

  const ticketId = String(formData.get("ticket_id") ?? "").trim();
  const assigneeRaw = String(formData.get("assignee") ?? "").trim();
  const assignee = assigneeRaw === "me" ? session.userId : assigneeRaw || null;
  if (!ticketId) return;

  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_assign_support_ticket", {
    p_ticket_id: ticketId,
    p_assignee: assignee,
  });

  revalidatePath("/admin/support");
  revalidatePath(`/admin/support/${ticketId}`);
}
