import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTOMATION_TEMPLATES, templatesForOrg } from "./templates.ts";

test("unified inbox is simulated; visual n8n builder stays Unavailable", () => {
  const unified = AUTOMATION_TEMPLATES.find((t) => t.id === "unified-inbox");
  const native = AUTOMATION_TEMPLATES.find((t) => t.id === "native-workflow-builder");
  const visual = AUTOMATION_TEMPLATES.find((t) => t.id === "visual-n8n-builder");
  assert.ok(unified);
  assert.ok(native);
  assert.ok(visual);
  assert.match(unified!.gateLabel ?? "", /Simulated|Meta/i);
  assert.match(native!.gateLabel ?? "", /Simulated/i);
  assert.match(visual!.gateLabel ?? "", /Unavailable/i);
});

test("n8n webhook can unlock without unlocking visual builder", () => {
  const withN8n = templatesForOrg("agency", { n8nConfigured: true });
  const hook = withN8n.find((t) => t.id === "n8n-webhook");
  const visual = withN8n.find((t) => t.id === "visual-n8n-builder");
  assert.equal(hook?.gate, "available");
  assert.equal(visual?.gate, "gated_n8n");
  assert.match(visual?.gateLabel ?? "", /OEM/i);
});
