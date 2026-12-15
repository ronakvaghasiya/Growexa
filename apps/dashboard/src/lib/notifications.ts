import { isFeatureEnabled } from "./feature-flags";
import { createDashboardSupabase, dashboardSupabaseReady } from "./supabase";

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  kind: string;
  createdAt: string;
  readAt: string | null;
};

/**
 * Tenant-scoped notification list. Requires notificationsBackend + live Supabase.
 * Never invents rows.
 */
export async function listNotifications(input: {
  userId: string;
  organizationId: string;
  limit?: number;
  cursor?: string | null;
}): Promise<{ items: AppNotification[]; unreadCount: number; nextCursor: string | null }> {
  if (!isFeatureEnabled("notificationsBackend") || !dashboardSupabaseReady()) {
    return { items: [], unreadCount: 0, nextCursor: null };
  }

  const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);
  const supabase = await createDashboardSupabase();

  let query = supabase
    .from("app_notifications")
    .select("id, title, body, href, kind, created_at, read_at")
    .eq("user_id", input.userId)
    .eq("organization_id", input.organizationId)
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (input.cursor) {
    query = query.lt("created_at", input.cursor);
  }

  const { data, error } = await query;
  if (error || !data) {
    return { items: [], unreadCount: 0, nextCursor: null };
  }

  const page = data.slice(0, limit);
  const nextCursor =
    data.length > limit ? (page[page.length - 1]?.created_at as string | undefined) ?? null : null;

  const { count } = await supabase
    .from("app_notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", input.userId)
    .eq("organization_id", input.organizationId)
    .is("read_at", null);

  return {
    items: page.map((row) => ({
      id: row.id as string,
      title: row.title as string,
      body: row.body as string,
      href: (row.href as string | null) ?? null,
      kind: (row.kind as string) ?? "system",
      createdAt: row.created_at as string,
      readAt: (row.read_at as string | null) ?? null,
    })),
    unreadCount: count ?? 0,
    nextCursor,
  };
}

export async function markNotificationsRead(input: {
  userId: string;
  organizationId: string;
  ids: string[];
}): Promise<{ ok: true; count: number } | { ok: false }> {
  void input.userId;
  if (!isFeatureEnabled("notificationsBackend") || !dashboardSupabaseReady()) {
    return { ok: false };
  }
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase.rpc("mark_app_notifications_read", {
    p_organization_id: input.organizationId,
    p_ids: input.ids.length > 0 ? input.ids : null,
  });
  if (error) return { ok: false };
  return { ok: true, count: typeof data === "number" ? data : 0 };
}
