import type { BlogArticle } from "../content/blog";
import { blogArticles } from "../content/blog";

type CmsRow = {
  slug: string;
  title: string;
  summary: string;
  body: string;
  published_at: string | null;
};

function paragraphsFromBody(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function rowToArticle(row: CmsRow): BlogArticle {
  const publishedAt = row.published_at
    ? row.published_at.slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  return {
    slug: row.slug,
    title: row.title,
    description: row.summary || row.title,
    publishedAt,
    paragraphs: paragraphsFromBody(row.body),
  };
}

/**
 * Merge static module articles with published CMS blog rows when Supabase anon is configured.
 * Empty when neither source has content — never fabricates posts.
 */
export async function listPublishedBlogArticles(): Promise<BlogArticle[]> {
  const bySlug = new Map<string, BlogArticle>();
  for (const article of blogArticles) {
    bySlug.set(article.slug, article);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anon) {
    return [...bySlug.values()];
  }

  try {
    const endpoint = new URL(`${url}/rest/v1/cms_documents`);
    endpoint.searchParams.set("select", "slug,title,summary,body,published_at");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("kind", "eq.blog");
    endpoint.searchParams.set("order", "published_at.desc");
    endpoint.searchParams.set("limit", "50");

    const res = await fetch(endpoint.toString(), {
      headers: {
        apikey: anon,
        Authorization: `Bearer ${anon}`,
        Accept: "application/json",
      },
      next: { revalidate: 60 },
    });

    if (!res.ok) return [...bySlug.values()];
    const rows = (await res.json()) as CmsRow[];
    for (const row of rows) {
      if (!row?.slug || !row?.title) continue;
      bySlug.set(row.slug, rowToArticle(row));
    }
  } catch {
    // Fail closed to static module only.
  }

  return [...bySlug.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function getPublishedBlogArticle(slug: string): Promise<BlogArticle | undefined> {
  const all = await listPublishedBlogArticles();
  return all.find((a) => a.slug === slug);
}
