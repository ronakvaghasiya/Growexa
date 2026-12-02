import {
  analyticsEventInputSchema,
  retentionUntilIso,
  stripDeniedProperties,
  type AnalyticsEventInput,
  type ValidatedAnalyticsEvent,
} from "./events";

export type IngestResult =
  | { ok: true; event: ValidatedAnalyticsEvent; deduped: false }
  | { ok: true; event: ValidatedAnalyticsEvent; deduped: true }
  | { ok: false; error: string; details?: string[] };

export type IngestContext = {
  /** Caller must already have verified membership for this org */
  authorizedOrganizationId: string;
  /** Existing event IDs for this tenant (dedupe window) */
  knownEventIds: ReadonlySet<string>;
  now?: Date;
  retentionDays?: number;
};

/**
 * Validate + tenant-scope + dedupe + PII strip. Pure — persistence is caller's job.
 */
export function ingestAnalyticsEvent(
  raw: unknown,
  ctx: IngestContext,
): IngestResult {
  const parsed = analyticsEventInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "invalid_event",
      details: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
    };
  }

  const input: AnalyticsEventInput = parsed.data;
  if (input.organizationId !== ctx.authorizedOrganizationId) {
    return { ok: false, error: "tenant_mismatch" };
  }

  const { cleaned, stripped } = stripDeniedProperties(input.properties);
  if (stripped.length > 0 && Object.keys(cleaned).length === 0 && Object.keys(input.properties).length > 0) {
    // All properties were PII — still accept event with empty props
  }

  const now = ctx.now ?? new Date();
  const event: ValidatedAnalyticsEvent = {
    ...input,
    properties: cleaned,
    ingestedAt: now.toISOString(),
    retentionUntil: retentionUntilIso(input.occurredAt, ctx.retentionDays, now),
  };

  if (ctx.knownEventIds.has(input.eventId)) {
    return { ok: true, event, deduped: true };
  }

  return { ok: true, event, deduped: false };
}

/** Deny cross-tenant reads in aggregation helpers. */
export function assertSameTenant(organizationId: string, rowOrgId: string): void {
  if (organizationId !== rowOrgId) throw new Error("cross_tenant_denied");
}
