/**
 * Local knowledge retrieval for AI agents.
 * Ranked keyword match over org-configured knowledge text — no invented snippets.
 */

export function searchKnowledgeBase(knowledge: string, query: string, limit = 5): string[] {
  const q = query.trim().toLowerCase();
  if (!q || !knowledge.trim()) return [];

  const chunks = knowledge
    .split(/\n{2,}|\r\n{2,}/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  // Fall back to line chunks when knowledge is a single block
  const units =
    chunks.length > 1
      ? chunks
      : knowledge
          .split(/\n/)
          .map((c) => c.trim())
          .filter((c) => c.length > 12);

  const terms = q.split(/\s+/).filter((t) => t.length > 1);
  const scored = units
    .map((chunk) => {
      const lower = chunk.toLowerCase();
      let score = 0;
      if (lower.includes(q)) score += 3;
      for (const t of terms) {
        if (lower.includes(t)) score += 1;
      }
      return { chunk, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, Math.max(1, Math.min(limit, 8))).map((s) => s.chunk.slice(0, 800));
}
