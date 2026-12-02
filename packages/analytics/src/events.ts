import { z } from "zod";

/** Versioned product analytics event schema — no free-form PII bags. */
export const ANALYTICS_EVENT_SCHEMA_VERSION = 1 as const;

/** Keys that must never appear in properties (case-insensitive). */
export const PII_PROPERTY_DENYLIST = [
  "email",
  "phone",
  "mobile",
  "name",
  "full_name",
  "fullname",
  "address",
  "ssn",
  "pan",
  "aadhaar",
  "password",
  "token",
  "access_token",
  "refresh_token",
  "authorization",
  "cookie",
  "ip",
  "ip_address",
] as const;

export const analyticsEventNameSchema = z.enum([
  "lead.created",
  "lead.stage_changed",
  "lead.won",
  "lead.lost",
  "automation.outcome",
  "studio.generation",
  /** Account created — emit only once an organization_id exists (post-onboarding). */
  "auth.signup",
  /** Workspace + membership created via complete_role_onboarding. */
  "onboarding.completed",
  /** User expressed paid/plan interest while live checkout may still be gated. */
  "billing.subscription_intent",
  "billing.subscription_event",
  "report.generated",
  "report.delivered",
  "page.view",
  "feature.used",
]);

export type AnalyticsEventName = z.infer<typeof analyticsEventNameSchema>;

export const analyticsEventInputSchema = z.object({
  schemaVersion: z.literal(ANALYTICS_EVENT_SCHEMA_VERSION).default(ANALYTICS_EVENT_SCHEMA_VERSION),
  eventId: z.string().uuid(),
  organizationId: z.string().uuid(),
  name: analyticsEventNameSchema,
  occurredAt: z.string().datetime({ offset: true }),
  actorUserId: z.string().uuid().nullable().optional(),
  /** Opaque client/session hash only — never raw IP/email */
  sessionHash: z.string().min(8).max(128).nullable().optional(),
  properties: z.record(z.union([z.string().max(200), z.number(), z.boolean(), z.null()])).default({}),
});

export type AnalyticsEventInput = z.infer<typeof analyticsEventInputSchema>;

export type ValidatedAnalyticsEvent = AnalyticsEventInput & {
  ingestedAt: string;
  retentionUntil: string;
};

const DEFAULT_RETENTION_DAYS = 365;

export function retentionUntilIso(
  occurredAt: string,
  retentionDays = DEFAULT_RETENTION_DAYS,
  now = new Date(),
): string {
  const base = new Date(occurredAt);
  const until = new Date(base.getTime() + retentionDays * 86_400_000);
  // Cap far-future clocks to now+retention
  const max = new Date(now.getTime() + retentionDays * 86_400_000);
  return (until.getTime() > max.getTime() ? max : until).toISOString();
}

export function stripDeniedProperties(
  properties: Record<string, string | number | boolean | null>,
): { cleaned: Record<string, string | number | boolean | null>; stripped: string[] } {
  const cleaned: Record<string, string | number | boolean | null> = {};
  const stripped: string[] = [];
  for (const [key, value] of Object.entries(properties)) {
    const lower = key.toLowerCase();
    if (PII_PROPERTY_DENYLIST.some((d) => lower === d || lower.includes(d))) {
      stripped.push(key);
      continue;
    }
    cleaned[key] = value;
  }
  return { cleaned, stripped };
}
