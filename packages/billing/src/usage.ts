import { z } from "zod";

export const usageEventSchema = z.object({
  organizationId: z.string().uuid(),
  meter: z.enum(["leads", "ai_credits", "automation", "seats"]),
  quantity: z.number().int().positive().max(1_000_000),
  idempotencyKey: z.string().min(8).max(160),
  periodStart: z.string().datetime(),
  periodEnd: z.string().datetime(),
  occurredAt: z.string().datetime().optional(),
});

export type UsageEvent = z.infer<typeof usageEventSchema> & {
  occurredAt: string;
};

export type UsageAggregate = {
  organizationId: string;
  meter: UsageEvent["meter"];
  periodStart: string;
  periodEnd: string;
  total: number;
};

/** In-memory atomic counter store for unit tests / single-node sandbox. */
export class UsageTracker {
  private events = new Map<string, UsageEvent>();
  private totals = new Map<string, number>();

  private aggKey(e: Pick<UsageEvent, "organizationId" | "meter" | "periodStart" | "periodEnd">) {
    return `${e.organizationId}|${e.meter}|${e.periodStart}|${e.periodEnd}`;
  }

  private idemKey(organizationId: string, idempotencyKey: string) {
    return `${organizationId}|${idempotencyKey}`;
  }

  record(raw: unknown): { ok: true; duplicate: boolean; aggregate: UsageAggregate } | { ok: false; errorCode: string } {
    const parsed = usageEventSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, errorCode: "invalid_input" };

    const event: UsageEvent = {
      ...parsed.data,
      occurredAt: parsed.data.occurredAt ?? new Date().toISOString(),
    };

    if (Date.parse(event.periodEnd) <= Date.parse(event.periodStart)) {
      return { ok: false, errorCode: "invalid_period" };
    }

    const idk = this.idemKey(event.organizationId, event.idempotencyKey);
    if (this.events.has(idk)) {
      const aggKey = this.aggKey(event);
      return {
        ok: true,
        duplicate: true,
        aggregate: {
          organizationId: event.organizationId,
          meter: event.meter,
          periodStart: event.periodStart,
          periodEnd: event.periodEnd,
          total: this.totals.get(aggKey) ?? 0,
        },
      };
    }

    this.events.set(idk, event);
    const aggKey = this.aggKey(event);
    const next = (this.totals.get(aggKey) ?? 0) + event.quantity;
    this.totals.set(aggKey, next);

    return {
      ok: true,
      duplicate: false,
      aggregate: {
        organizationId: event.organizationId,
        meter: event.meter,
        periodStart: event.periodStart,
        periodEnd: event.periodEnd,
        total: next,
      },
    };
  }

  getAggregate(
    organizationId: string,
    meter: UsageEvent["meter"],
    periodStart: string,
    periodEnd: string,
  ): number {
    return this.totals.get(this.aggKey({ organizationId, meter, periodStart, periodEnd })) ?? 0;
  }

  /** Cross-tenant isolation check helper. */
  belongsToTenant(idempotencyKey: string, organizationId: string): boolean {
    const ev = this.events.get(this.idemKey(organizationId, idempotencyKey));
    return Boolean(ev);
  }

  reset() {
    this.events.clear();
    this.totals.clear();
  }
}

export function billingPeriodFor(now = new Date(), interval: "month" | "year" = "month") {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end =
    interval === "year"
      ? new Date(Date.UTC(now.getUTCFullYear() + 1, 0, 1))
      : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { periodStart: start.toISOString(), periodEnd: end.toISOString() };
}
