import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { ingestAnalyticsEvent, assertSameTenant } from "./ingest";
import { ANALYTICS_EVENT_SCHEMA_VERSION } from "./events";

const orgA = "11111111-1111-4111-8111-111111111111";
const orgB = "22222222-2222-4222-8222-222222222222";

test("validates and strips PII properties", () => {
  const eventId = randomUUID();
  const result = ingestAnalyticsEvent(
    {
      schemaVersion: ANALYTICS_EVENT_SCHEMA_VERSION,
      eventId,
      organizationId: orgA,
      name: "lead.created",
      occurredAt: "2026-03-01T10:00:00.000Z",
      properties: { email: "a@b.com", source: "web", lead_count: 1 },
    },
    { authorizedOrganizationId: orgA, knownEventIds: new Set() },
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.deduped, false);
  assert.equal(result.event.properties.email, undefined);
  assert.equal(result.event.properties.source, "web");
  assert.ok(result.event.retentionUntil);
});

test("rejects tenant mismatch", () => {
  const result = ingestAnalyticsEvent(
    {
      eventId: randomUUID(),
      organizationId: orgB,
      name: "page.view",
      occurredAt: "2026-03-01T10:00:00.000Z",
      properties: {},
    },
    { authorizedOrganizationId: orgA, knownEventIds: new Set() },
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error, "tenant_mismatch");
});

test("deduplicates by eventId", () => {
  const eventId = randomUUID();
  const raw = {
    eventId,
    organizationId: orgA,
    name: "feature.used",
    occurredAt: "2026-03-01T10:00:00.000Z",
    properties: { feature: "reports" },
  };
  const first = ingestAnalyticsEvent(raw, {
    authorizedOrganizationId: orgA,
    knownEventIds: new Set(),
  });
  assert.equal(first.ok && !first.deduped, true);
  const second = ingestAnalyticsEvent(raw, {
    authorizedOrganizationId: orgA,
    knownEventIds: new Set([eventId]),
  });
  assert.equal(second.ok && second.deduped, true);
});

test("rejects invalid payload", () => {
  const result = ingestAnalyticsEvent(
    { eventId: "not-uuid", organizationId: orgA, name: "nope", occurredAt: "bad" },
    { authorizedOrganizationId: orgA, knownEventIds: new Set() },
  );
  assert.equal(result.ok, false);
});

test("assertSameTenant throws cross-tenant", () => {
  assert.throws(() => assertSameTenant(orgA, orgB), /cross_tenant_denied/);
});

test("accepts Batch 7 funnel event names", () => {
  for (const name of ["auth.signup", "onboarding.completed", "billing.subscription_intent"] as const) {
    const result = ingestAnalyticsEvent(
      {
        eventId: randomUUID(),
        organizationId: orgA,
        name,
        occurredAt: "2026-12-02T10:00:00.000Z",
        properties: { role: "agency" },
      },
      { authorizedOrganizationId: orgA, knownEventIds: new Set() },
    );
    assert.equal(result.ok, true, name);
  }
});
