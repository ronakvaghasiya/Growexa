import assert from "node:assert/strict";
import test from "node:test";
import {
  ingestKnowledgeDocument,
  retrieveKnowledgeExcerpts,
  softDeleteKnowledgeDoc,
} from "./knowledge";

test("validate mime/size; isolate retrieval; soft delete", () => {
  const bad = ingestKnowledgeDocument({
    organizationId: "org",
    title: "x",
    content: "hi",
    mimeType: "application/pdf",
  });
  assert.equal(bad.ok, false);

  const ok = ingestKnowledgeDocument({
    organizationId: "org",
    title: "FAQ",
    content: "Refunds within 7 days",
  });
  assert.equal(ok.ok, true);
  if (!ok.ok) return;

  const doc = { id: "1", ...ok.doc };
  const other = {
    ...doc,
    id: "2",
    organizationId: "other",
    title: "Secret",
    content: "cross tenant",
  };

  const retrieved = retrieveKnowledgeExcerpts([doc, other], {
    organizationId: "org",
    query: "refunds",
  });
  assert.equal(retrieved.excerpts.length, 1);
  assert.match(retrieved.excerpts[0]!.snippet, /UNTRUSTED_DOC/);

  const deleted = softDeleteKnowledgeDoc(doc);
  assert.ok(deleted.deletedAt);
  assert.equal(deleted.content, "[deleted]");
});
