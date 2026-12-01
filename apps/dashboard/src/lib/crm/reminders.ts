import {
  deriveFollowUpStatus,
  shouldAttemptReminder,
  type FollowUpStatus,
} from "./follow-ups";
import { dispatchN8nLeadWorkflow } from "./automation";

export type ReminderCandidate = {
  id: string;
  organization_id: string;
  lead_id: string;
  status: FollowUpStatus;
  due_at: string;
  reminder_attempts: number;
  last_reminded_at: string | null;
  title: string;
};

export type ReminderProcessResult = {
  id: string;
  action: "skipped" | "reminded" | "marked_overdue";
  reason?: string;
};

/**
 * Pure scheduler step for follow-up reminders.
 * Idempotent: skips when attempts exhausted or interval not elapsed.
 */
export async function processFollowUpReminders(
  rows: ReminderCandidate[],
  opts?: { now?: Date; maxAttempts?: number; dispatch?: boolean },
): Promise<ReminderProcessResult[]> {
  const now = opts?.now ?? new Date();
  const results: ReminderProcessResult[] = [];

  for (const row of rows) {
    const derived = deriveFollowUpStatus({ status: row.status, dueAt: row.due_at, now });
    if (derived === "completed" || derived === "cancelled") {
      results.push({ id: row.id, action: "skipped", reason: derived });
      continue;
    }

    const attempt = shouldAttemptReminder({
      status: derived,
      attempts: row.reminder_attempts,
      maxAttempts: opts?.maxAttempts ?? 3,
      lastRemindedAt: row.last_reminded_at,
      now,
    });

    if (!attempt) {
      results.push({
        id: row.id,
        action: derived === "overdue" && row.status !== "overdue" ? "marked_overdue" : "skipped",
        reason: "retry_limit_or_interval",
      });
      continue;
    }

    if (opts?.dispatch !== false) {
      await dispatchN8nLeadWorkflow(
        {
          organizationId: row.organization_id,
          workflowKey: "follow_up_due",
          payload: { followUpId: row.id, leadId: row.lead_id, title: row.title },
        },
        { dryRun: true },
      );
    }

    results.push({ id: row.id, action: "reminded" });
  }

  return results;
}
