export type FollowUpStatus = "pending" | "due" | "completed" | "cancelled" | "overdue";

export function deriveFollowUpStatus(input: {
  status: FollowUpStatus;
  dueAt: string | Date;
  now?: Date;
}): FollowUpStatus {
  if (input.status === "completed" || input.status === "cancelled") return input.status;
  const due = input.dueAt instanceof Date ? input.dueAt : new Date(input.dueAt);
  const now = input.now ?? new Date();
  if (Number.isNaN(due.getTime())) return input.status;
  if (due.getTime() < now.getTime()) return "overdue";
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  if (due >= startOfDay && due <= endOfDay) return "due";
  return "pending";
}

export function buildReminderKey(leadId: string, dueAtIso: string, title: string): string {
  const normalized = `${leadId}|${dueAtIso}|${title.trim().toLowerCase()}`;
  return normalized.slice(0, 160);
}

export function shouldAttemptReminder(input: {
  status: FollowUpStatus;
  attempts: number;
  maxAttempts?: number;
  lastRemindedAt?: string | null;
  now?: Date;
  minIntervalMs?: number;
}): boolean {
  const max = input.maxAttempts ?? 3;
  if (input.attempts >= max) return false;
  if (input.status === "completed" || input.status === "cancelled") return false;
  if (input.status !== "due" && input.status !== "overdue" && input.status !== "pending") {
    return false;
  }
  if (!input.lastRemindedAt) return true;
  const last = new Date(input.lastRemindedAt).getTime();
  const now = (input.now ?? new Date()).getTime();
  const minInterval = input.minIntervalMs ?? 60 * 60 * 1000;
  return now - last >= minInterval;
}

export function bucketFollowUps<T extends { status: FollowUpStatus; due_at: string }>(
  rows: T[],
  now = new Date(),
): { overdue: T[]; dueToday: T[]; upcoming: T[] } {
  const overdue: T[] = [];
  const dueToday: T[] = [];
  const upcoming: T[] = [];

  for (const row of rows) {
    if (row.status === "completed" || row.status === "cancelled") continue;
    const derived = deriveFollowUpStatus({ status: row.status, dueAt: row.due_at, now });
    if (derived === "overdue") overdue.push(row);
    else if (derived === "due") dueToday.push(row);
    else upcoming.push(row);
  }

  return { overdue, dueToday, upcoming };
}
