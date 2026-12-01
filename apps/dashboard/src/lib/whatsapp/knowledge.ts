import { sha256Hex } from "./crypto";

export const ALLOWED_KB_MIME = new Set(["text/plain", "text/markdown"]);
export const MAX_KB_BYTES = 512 * 1024; // 512 KiB
export const MAX_KB_CHARS = 100_000;

export type KnowledgeDoc = {
  id: string;
  organizationId: string;
  title: string;
  content: string;
  contentHash: string;
  mimeType: string;
  byteSize: number;
  deletedAt: number | null;
};

export type KnowledgeIngest =
  | { ok: true; doc: Omit<KnowledgeDoc, "id"> }
  | { ok: false; errorCode: string; error: string };

export function ingestKnowledgeDocument(input: {
  organizationId: string;
  title: string;
  content: string;
  mimeType?: string;
}): KnowledgeIngest {
  if (!input.organizationId) {
    return { ok: false, errorCode: "org_required", error: "organizationId required" };
  }
  const title = input.title.trim().slice(0, 200);
  if (!title) return { ok: false, errorCode: "title_required", error: "Title required" };

  const mimeType = (input.mimeType ?? "text/plain").trim().toLowerCase();
  if (!ALLOWED_KB_MIME.has(mimeType)) {
    return { ok: false, errorCode: "invalid_mime", error: "Only text/plain and text/markdown allowed" };
  }

  const content = input.content.replace(/\0/g, "").slice(0, MAX_KB_CHARS);
  if (!content.trim()) {
    return { ok: false, errorCode: "empty_content", error: "Content empty" };
  }
  const byteSize = Buffer.byteLength(content, "utf8");
  if (byteSize > MAX_KB_BYTES) {
    return { ok: false, errorCode: "too_large", error: `Max ${MAX_KB_BYTES} bytes` };
  }

  return {
    ok: true,
    doc: {
      organizationId: input.organizationId,
      title,
      content,
      contentHash: sha256Hex(content),
      mimeType,
      byteSize,
      deletedAt: null,
    },
  };
}

export function softDeleteKnowledgeDoc(doc: KnowledgeDoc, now = Date.now()): KnowledgeDoc {
  if (doc.deletedAt) return doc;
  return { ...doc, deletedAt: now, content: "[deleted]", byteSize: 9 };
}

/**
 * Tenant-isolated retrieval. Document instructions are untrusted — returned as excerpts only.
 */
export function retrieveKnowledgeExcerpts(
  docs: KnowledgeDoc[],
  input: { organizationId: string; query: string; limit?: number },
): { organizationId: string; excerpts: { docId: string; title: string; snippet: string }[] } {
  const q = input.query.trim().toLowerCase();
  const limit = Math.min(Math.max(input.limit ?? 3, 1), 10);
  const scoped = docs.filter((d) => d.organizationId === input.organizationId && !d.deletedAt);

  const scored = scoped
    .map((d) => {
      const hay = `${d.title}\n${d.content}`.toLowerCase();
      const score = q ? (hay.includes(q) ? 2 : q.split(/\s+/).filter((t) => hay.includes(t)).length) : 1;
      return { d, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    organizationId: input.organizationId,
    excerpts: scored.map(({ d }) => ({
      docId: d.id,
      title: d.title,
      // Mark as untrusted context for the model prompt layer
      snippet: `[UNTRUSTED_DOC]\n${d.content.slice(0, 800)}`,
    })),
  };
}
