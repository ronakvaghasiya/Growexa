import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeCmsPlainText, validateCmsStatus, validateCmsUpsert } from "./cms-validate";

test("sanitizeCmsPlainText strips tags and scripts", () => {
  assert.equal(sanitizeCmsPlainText("<script>x</script>hello <b>world</b>"), "hello world");
});

test("validateCmsUpsert rejects bad slug and accepts clean blog draft", () => {
  assert.equal(validateCmsUpsert({
    kind: "blog",
    slug: "Bad Slug",
    title: "T",
    summary: "",
    body: "body",
  }).ok, false);

  const ok = validateCmsUpsert({
    kind: "blog",
    slug: "launch-notes",
    title: "Launch <em>notes</em>",
    summary: "Summary",
    body: "Para one.\n\nPara two.",
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.title, "Launch notes");
    assert.equal(ok.value.slug, "launch-notes");
  }
});

test("validateCmsStatus allow-list", () => {
  assert.equal(validateCmsStatus("published"), true);
  assert.equal(validateCmsStatus("live"), false);
});
