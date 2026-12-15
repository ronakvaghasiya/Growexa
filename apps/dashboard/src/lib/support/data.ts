import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";

export type SupportTicketSummary = {
  id: string;
  subject: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
};

export type SupportMessage = {
  id: string;
  body: string;
  visibility: string;
  createdAt: string;
  authorUserId: string;
};

export async function listMySupportTickets(organizationId: string): Promise<SupportTicketSummary[]> {
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("support_tickets")
    .select("id, subject, status, priority, created_at, updated_at")
    .eq("organization_id", organizationId)
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id as string,
    subject: row.subject as string,
    status: row.status as string,
    priority: row.priority as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }));
}

export async function listTicketMessages(ticketId: string): Promise<SupportMessage[]> {
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("support_ticket_messages")
    .select("id, body, visibility, created_at, author_user_id")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id as string,
    body: row.body as string,
    visibility: row.visibility as string,
    createdAt: row.created_at as string,
    authorUserId: row.author_user_id as string,
  }));
}
