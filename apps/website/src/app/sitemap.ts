import type { MetadataRoute } from "next";
import { listPublishedBlogArticles } from "../lib/cms-blog";
import { absoluteUrl } from "../lib/seo";
import { publicRoutes } from "../lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const routes: MetadataRoute.Sitemap = publicRoutes.map((path) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));

  const articles = await listPublishedBlogArticles();
  for (const article of articles) {
    routes.push({
      url: absoluteUrl(`/blog/${article.slug}`),
      lastModified: new Date(article.publishedAt),
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  return routes;
}
