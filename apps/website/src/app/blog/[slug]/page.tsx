import { notFound } from "next/navigation";
import { Container } from "@growexa/ui";
import { getPublishedBlogArticle, listPublishedBlogArticles } from "../../../lib/cms-blog";
import { pageMetadata } from "../../../lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const articles = await listPublishedBlogArticles();
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedBlogArticle(slug);
  if (!article) {
    return pageMetadata({
      title: "Article not found",
      description: "Unknown blog slug",
      path: `/blog/${slug}`,
      noIndex: true,
    });
  }
  return pageMetadata({
    title: article.title,
    description: article.description,
    path: `/blog/${article.slug}`,
  });
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedBlogArticle(slug);
  if (!article) notFound();

  return (
    <article className="py-16 sm:py-20">
      <Container className="max-w-3xl">
        <p className="text-sm font-medium uppercase tracking-wide text-brand">Blog</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          {article.title}
        </h1>
        <p className="mt-3 text-sm text-ink-muted">
          <time dateTime={article.publishedAt}>{article.publishedAt}</time>
        </p>
        <div className="mt-8 space-y-4 text-base leading-relaxed text-ink-muted">
          {article.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
        </div>
      </Container>
    </article>
  );
}
