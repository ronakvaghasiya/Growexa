import Link from "next/link";
import { Container } from "@growexa/ui";
import { blogArticles } from "../../content/blog";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Blog",
  description: "Growexa articles. Index stays empty until real editorial content exists.",
  path: "/blog",
});

export default function BlogIndexPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container className="max-w-3xl">
        <p className="text-sm font-medium uppercase tracking-wide text-brand">Blog</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Notes and updates
        </h1>
        <p className="mt-4 text-lg text-ink-muted">
          Content-driven routes are ready. We do not fabricate articles—this index lists only entries in
          the content module.
        </p>

        {blogArticles.length === 0 ? (
          <p className="mt-10 rounded-lg border border-dashed border-border bg-bg-muted/40 p-6 text-sm text-ink-muted">
            No published articles yet. Check back after editorial content is approved.
          </p>
        ) : (
          <ul className="mt-10 divide-y divide-border border-y border-border">
            {blogArticles.map((article) => (
              <li key={article.slug} className="py-5">
                <Link
                  href={`/blog/${article.slug}`}
                  className="font-display text-xl font-semibold text-ink hover:text-brand focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {article.title}
                </Link>
                <p className="mt-2 text-sm text-ink-muted">{article.description}</p>
                <p className="mt-2 text-xs text-ink-muted">
                  <time dateTime={article.publishedAt}>{article.publishedAt}</time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  );
}
