import { AudiencePageView } from "../../../components/audience-page";
import { audiences } from "../../../content/audiences";
import { pageMetadata } from "../../../lib/seo";

export const metadata = pageMetadata({
  title: "For Creators",
  description: "Creator tools and AI content are planned and feature-gated — soft interest CTA only.",
  path: "/for/creators",
});

export default function ForCreatorsPage() {
  return <AudiencePageView page={audiences.creators} />;
}
