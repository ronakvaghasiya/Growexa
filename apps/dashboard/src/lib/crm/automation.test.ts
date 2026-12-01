import assert from "node:assert/strict";
import test from "node:test";
import { dispatchN8nLeadWorkflow } from "./automation";

test("unapproved workflow denied", async () => {
  const result = await dispatchN8nLeadWorkflow(
    { organizationId: "org", workflowKey: "instagram_auto_dm", payload: {} },
    { env: {} },
  );
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.errorCode, "license_gate");
});

test("n8n gated without secrets", async () => {
  const result = await dispatchN8nLeadWorkflow(
    { organizationId: "org", workflowKey: "lead_created", payload: { leadId: "1" } },
    { env: {} },
  );
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.status, "gated");
});

test("replay protection short-circuits", async () => {
  const result = await dispatchN8nLeadWorkflow(
    { organizationId: "org", workflowKey: "lead_created", payload: {} },
    {
      env: { N8N_LEAD_WEBHOOK_URL: "https://example.com/hook", N8N_LEAD_WEBHOOK_SECRET: "sec" },
      alreadyDispatched: true,
    },
  );
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.status, "replayed");
});

test("dry-run sandbox succeeds when configured", async () => {
  const result = await dispatchN8nLeadWorkflow(
    { organizationId: "org", workflowKey: "follow_up_due", payload: { dummy: true } },
    {
      env: { N8N_LEAD_WEBHOOK_URL: "https://example.com/hook", N8N_LEAD_WEBHOOK_SECRET: "sec" },
      dryRun: true,
    },
  );
  assert.equal(result.ok, true);
});
