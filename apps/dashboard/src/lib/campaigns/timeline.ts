import type { TimelineEvent } from "./types";

export type TimelineEventInput = {
  id: string;
  eventType: string;
  title: string;
  occurredAt: string;
};

export function sortTimelineEvents(
  events: TimelineEventInput[],
  timezone: string,
): TimelineEvent[] {
  return [...events]
    .filter((e) => Number.isFinite(Date.parse(e.occurredAt)))
    .sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt))
    .map((e) => ({
      id: e.id,
      eventType: e.eventType,
      title: e.title,
      occurredAt: new Date(e.occurredAt).toISOString(),
      timezone: timezone || "Asia/Kolkata",
    }));
}

export function filterTimelineForTenant(input: {
  events: Array<TimelineEventInput & { organizationId: string }>;
  organizationId: string;
  timezone: string;
}): TimelineEvent[] {
  return sortTimelineEvents(
    input.events.filter((e) => e.organizationId === input.organizationId),
    input.timezone,
  );
}

export function validateTimelineEventDraft(input: {
  eventType?: string;
  title?: string;
  occurredAt?: string;
}):
  | { ok: true; value: { eventType: string; title: string; occurredAt: string } }
  | { ok: false; error: string } {
  const eventType = typeof input.eventType === "string" ? input.eventType.trim() : "";
  if (!eventType || eventType.length > 64) return { ok: false, error: "invalid_event_type" };

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title || title.length > 200) return { ok: false, error: "invalid_title" };

  if (typeof input.occurredAt !== "string" || !Number.isFinite(Date.parse(input.occurredAt))) {
    return { ok: false, error: "invalid_occurred_at" };
  }

  return {
    ok: true,
    value: {
      eventType,
      title,
      occurredAt: new Date(input.occurredAt).toISOString(),
    },
  };
}
