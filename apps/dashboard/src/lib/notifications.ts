import { isFeatureEnabled } from "./feature-flags";

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
};

/**
 * Tenant-scoped notification contract.
 * Backend table is not shipped yet — always return empty authorized list (no fake events).
 */
export async function listNotifications(input: {
  userId: string;
  organizationId: string;
  limit?: number;
  cursor?: string | null;
}): Promise<{ items: AppNotification[]; unreadCount: number; nextCursor: string | null }> {
  void input;
  if (!isFeatureEnabled("notificationsBackend")) {
    return { items: [], unreadCount: 0, nextCursor: null };
  }
  // Live path reserved for future service — never invent rows.
  return { items: [], unreadCount: 0, nextCursor: null };
}

export async function markNotificationsRead(input: {
  userId: string;
  organizationId: string;
  ids: string[];
}): Promise<{ ok: true }> {
  void input;
  // Idempotent no-op until backend exists
  return { ok: true };
}
