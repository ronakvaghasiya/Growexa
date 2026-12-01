/**
 * Content-driven blog. Empty by design — no fabricated articles.
 * Add entries only when real editorial content exists.
 */

export type BlogArticle = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  /** Plain markdown-ish paragraphs; rendered as text nodes only (no HTML). */
  paragraphs: string[];
};

export const blogArticles: BlogArticle[] = [];

export function getArticle(slug: string): BlogArticle | undefined {
  return blogArticles.find((article) => article.slug === slug);
}
