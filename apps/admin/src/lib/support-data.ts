import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type AdminSupportTicket = {
  id: string;
  organizationId: string;
  createdBy: string;
  subject: string;
  status: string;
  priority: string;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminSupportMessage = {
  id: string;
  body: string;
  visibility: string;
  authorUserId: string;
  createdAt: string;
};

export async function listSupportTickets(input: {
  q?: string;
  status?: string;
  page: number;
  pageSize?: number;
}): Promise<{ rows: AdminSupportTicket[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const pageSize = input.pageSize ?? 20;
  const from = Math.max(0, (input.page - 1) * pageSize);
  const supabase = await createAdminSupabase();

  let query = supabase
    .from("support_tickets")
    .select("id, organization_id, created_by, subject, status, priority, assigned_to, created_at, updated_at", {
      count: "exact",
    })
    .order("updated_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (input.status && input.status !== "all") {
    query = query.eq("status", input.status);
  }
  if (input.q?.trim()) {
    query = query.ilike("subject", `%${input.q.trim()}%`);
  }

  const { data, count, error } = await query;
  if (error || !data) return { rows: [], total: 0 };

  return {
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id as string,
      organizationId: row.organization_id as string,
      createdBy: row.created_by as string,
      subject: row.subject as string,
      status: row.status as string,
      priority: row.priority as string,
      assignedTo: (row.assigned_to as string | null) ?? null,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    })),
  };
}

export async function getSupportTicket(id: string): Promise<{
  ticket: AdminSupportTicket | null;
  messages: AdminSupportMessage[];
}> {
  if (!adminSupabaseReady()) return { ticket: null, messages: [] };
  const supabase = await createAdminSupabase();
  const { data: ticket } = await supabase
    .from("support_tickets")
    .select("id, organization_id, created_by, subject, status, priority, assigned_to, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();

  if (!ticket) return { ticket: null, messages: [] };

  const { data: messages } = await supabase
    .from("support_ticket_messages")
    .select("id, body, visibility, author_user_id, created_at")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true })
    .limit(200);

  return {
    ticket: {
      id: ticket.id as string,
      organizationId: ticket.organization_id as string,
      createdBy: ticket.created_by as string,
      subject: ticket.subject as string,
      status: ticket.status as string,
      priority: ticket.priority as string,
      assignedTo: (ticket.assigned_to as string | null) ?? null,
      createdAt: ticket.created_at as string,
      updatedAt: ticket.updated_at as string,
    },
    messages: (messages ?? []).map((m) => ({
      id: m.id as string,
      body: m.body as string,
      visibility: m.visibility as string,
      authorUserId: m.author_user_id as string,
      createdAt: m.created_at as string,
    })),
  };
}
