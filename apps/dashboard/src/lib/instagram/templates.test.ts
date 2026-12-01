import assert from "node:assert/strict";
import test from "node:test";
import { escapeSubstitution, previewTemplate, renderTemplate, validateReplyTemplate } from "./templates";

test("validate + escape substitutions", () => {
  const v = validateReplyTemplate({
    organizationId: "org",
    name: "Welcome",
    body: "Hi {{username}} — thanks for commenting!",
  });
  assert.equal(v.ok, true);

  const badVar = validateReplyTemplate({
    organizationId: "org",
    name: "x",
    body: "Secret {{access_token}}",
  });
  assert.equal(badVar.ok, false);

  const rendered = renderTemplate("Hi {{username}}", { username: "<script>x</script>" });
  assert.equal(rendered.ok, true);
  if (rendered.ok) {
    assert.ok(rendered.text.includes("&lt;script&gt;"));
    assert.equal(rendered.text.includes("<script>"), false);
  }

  assert.ok(escapeSubstitution("a&b").includes("&amp;"));
  assert.ok(previewTemplate("Hi {{username}}", { username: "Ada" }).includes("Ada"));
});
