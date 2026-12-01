import assert from "node:assert/strict";
import test from "node:test";
import { canAccessTenantRow, filterTenantRows } from "@growexa/auth/tenant";
import { aggregateLeadAnalytics } from "./analytics";
import { dispatchN8nLeadWorkflow } from "./automation";
import { buildReminderKey, deriveFollowUpStatus } from "./follow-ups";
import { qualifyLeadIntent } from "./lead-ai";
import { parseLeadCsv } from "./lead-csv";
import { sendFollowUpEmail } from "./lead-email";
import { scoreLead } from "./lead-scoring";
import { canTransitionLeadStatus } from "./lead-status";
import { validateLeadWrite } from "./lead-validation";
import { hmacSha256Hex, validateIngestPayload, verifyIngestSignature } from "./lead-webhook";
import { resetRateLimitBuckets, takeRateLimitToken } from "./rate-limit";

test("e2e sandbox: capture → qualify gate → score → assign tenant → follow-up → report", async () => {
  // Capture validation + signature
  const secret = "sandbox-ingest-secret!!";
  const payload = { full_name: "Pilot Lead", email: "pilot@example.com", consent: true, source: "web" };
  const body = JSON.stringify(payload);
  const validated = validateIngestPayload(payload);
  assert.equal(validated.ok, true);
  const sig = hmacSha256Hex(secret, body);
  assert.equal(verifyIngestSignature({ secret, body, signatureHeader: `sha256=${sig}` }), true);

  // Rate limit + duplicate delivery window
  resetRateLimitBuckets();
  assert.equal(takeRateLimitToken("e2e", 1).allowed, true);
  assert.equal(takeRateLimitToken("e2e", 1).allowed, false);

  // AI gated without key — no fake score from AI
  const ai = await qualifyLeadIntent(
    { hasEmail: true, hasPhone: false, notes: "Want Lead CRM pilot" },
    { env: {} },
  );
  assert.equal(ai.ok, false);

  // Deterministic score
  const score = scoreLead({
    status: "new",
    hasEmail: true,
    hasPhone: false,
    hasSource: true,
    hasConsent: true,
    hasNextAction: true,
    notesLength: 30,
  });
  assert.ok(score.total > 0 && score.total <= 100);

  // Stage transition + assignment membership check via tenant helpers
  assert.equal(canTransitionLeadStatus("new", "contacted"), true);
  const orgA = "11111111-1111-4111-8111-111111111111";
  const orgB = "22222222-2222-4222-8222-222222222222";
  const actor = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const memberships = [
    { organizationId: orgA, userId: actor, status: "active" as const },
  ];
  const rows = [
    { id: "1", organizationId: orgA },
    { id: "2", organizationId: orgB },
  ];
  assert.equal(canAccessTenantRow(actor, rows[0]!, memberships), true);
  assert.equal(canAccessTenantRow(actor, rows[1]!, memberships), false);
  assert.equal(filterTenantRows(actor, rows, memberships).length, 1);

  // Follow-up reminder key + status
  const due = "2026-12-01T10:00:00.000Z";
  const key = buildReminderKey("lead-1", due, "Call");
  assert.ok(key.includes("lead-1"));
  assert.equal(
    deriveFollowUpStatus({ status: "pending", dueAt: due, now: new Date("2026-12-02T00:00:00Z") }),
    "overdue",
  );

  // Email provider failure / gated
  const email = await sendFollowUpEmail(
    {
      toEmail: "pilot@example.com",
      templateKey: "reminder",
      consentAt: new Date().toISOString(),
      emailSuppressed: false,
    },
    { env: {} },
  );
  assert.equal(email.ok, false);

  // n8n provider failure mocked
  const n8nFail = await dispatchN8nLeadWorkflow(
    { organizationId: orgA, workflowKey: "lead_created", payload: { leadId: "1" } },
    {
      env: { N8N_LEAD_WEBHOOK_URL: "https://example.com/hook", N8N_LEAD_WEBHOOK_SECRET: "x" },
      fetchImpl: async () => new Response("nope", { status: 500 }),
    },
  );
  assert.equal(n8nFail.ok, false);

  // Reporting
  const analytics = aggregateLeadAnalytics([
    {
      status: "contacted",
      source: "web",
      created_at: "2026-12-01T00:00:00Z",
      contacted_at: "2026-12-01T01:00:00Z",
    },
  ]);
  assert.equal(analytics.leadCount, 1);
  assert.equal(analytics.conversionRate, null);

  // CSV import preview errors
  const csv = parseLeadCsv("email,status\nbad,new\n");
  assert.ok(csv.errors.length > 0);

  // Manual write validation
  const write = validateLeadWrite({ fullName: "Pilot Lead", email: "pilot@example.com", consent: true });
  assert.equal(write.ok, true);
});
