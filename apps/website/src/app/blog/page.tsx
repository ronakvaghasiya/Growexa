import Link from "next/link";
import { Container } from "@growexa/ui";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { PageCtaBand } from "../../components/page-cta-band";
import { listPublishedBlogArticles } from "../../lib/cms-blog";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Blog",
  description: "Growexa articles. Index stays empty until real editorial content exists.",
  path: "/blog",
});

export const dynamic = "force-dynamic";

export default async function BlogIndexPage() {
  const articles = await listPublishedBlogArticles();

  return (
    <>
      <MarketingPageHero
        eyebrow="Blog"
        title="Notes and updates"
        description="Published CMS posts appear here. Drafts stay private — we do not fabricate articles."
      />
      <section className="py-16 sm:py-20">
        <Container className="max-w-3xl">
          {articles.length === 0 ? (
            <p className="rounded-md border border-dashed border-border bg-bg-muted/40 px-4 py-5 text-sm text-ink-muted">
              No published articles yet. Check back after editorial content is approved.
            </p>
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {articles.map((article) => (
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
      <PageCtaBand
        title="Prefer a live walkthrough?"
        description="Skip empty editorial — book a demo of Lead CRM instead."
        secondaryHref="/resources"
        secondaryLabel="Pilot checklist"
      />
    </>
  );
}
