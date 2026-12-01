import assert from "node:assert/strict";
import test from "node:test";
import {
  buildReminderKey,
  bucketFollowUps,
  deriveFollowUpStatus,
  shouldAttemptReminder,
} from "./follow-ups";

test("derive overdue/due/pending", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  assert.equal(
    deriveFollowUpStatus({ status: "pending", dueAt: "2026-11-30T12:00:00Z", now }),
    "overdue",
  );
  assert.equal(
    deriveFollowUpStatus({ status: "pending", dueAt: "2026-12-01T18:00:00Z", now }),
    "due",
  );
  assert.equal(
    deriveFollowUpStatus({ status: "completed", dueAt: "2026-11-01T00:00:00Z", now }),
    "completed",
  );
});

test("reminder idempotency helpers", () => {
  const key = buildReminderKey("lead-1", "2026-12-01T00:00:00Z", "Call back");
  assert.equal(key, buildReminderKey("lead-1", "2026-12-01T00:00:00Z", "Call back"));
  assert.equal(
    shouldAttemptReminder({ status: "overdue", attempts: 3, maxAttempts: 3 }),
    false,
  );
  assert.equal(shouldAttemptReminder({ status: "due", attempts: 0 }), true);
});

test("bucket follow-ups", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  const buckets = bucketFollowUps(
    [
      { status: "pending" as const, due_at: "2026-11-01T00:00:00Z" },
      { status: "pending" as const, due_at: "2026-12-01T15:00:00Z" },
      { status: "pending" as const, due_at: "2026-12-05T00:00:00Z" },
      { status: "completed" as const, due_at: "2026-11-01T00:00:00Z" },
    ],
    now,
  );
  assert.equal(buckets.overdue.length, 1);
  assert.equal(buckets.dueToday.length, 1);
  assert.equal(buckets.upcoming.length, 1);
});
