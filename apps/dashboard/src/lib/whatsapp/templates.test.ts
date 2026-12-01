import assert from "node:assert/strict";
import test from "node:test";
import { assertTemplateSendable, renderTemplate, validateWaTemplate } from "./templates";

test("validate template variables and secrets", () => {
  const ok = validateWaTemplate({
    organizationId: "org",
    name: "Order Update",
    body: "Hi {{name}}, order {{order_id}}",
    category: "utility",
  });
  assert.equal(ok.ok, true);

  const badVar = validateWaTemplate({
    organizationId: "org",
    name: "x",
    body: "Hi {{evil}}",
  });
  assert.equal(badVar.ok, false);

  const secret = validateWaTemplate({
    organizationId: "org",
    name: "x",
    body: "token access_token=abc",
  });
  assert.equal(secret.ok, false);
});

test("only approved templates sendable; substitutions required", () => {
  assert.equal(
    assertTemplateSendable({ providerStatus: "pending", enabled: true }).ok,
    false,
  );
  assert.equal(
    assertTemplateSendable({ providerStatus: "approved", enabled: true }).ok,
    true,
  );

  const missing = renderTemplate("Hi {{name}}", {});
  assert.equal(missing.ok, false);

  const rendered = renderTemplate("Hi {{name}}", { name: "Sam" });
  assert.equal(rendered.ok, true);
  if (rendered.ok) assert.match(rendered.text, /Sam/);
});
