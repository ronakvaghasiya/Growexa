import { AudiencePageView } from "../../../components/audience-page";
import { audiences } from "../../../content/audiences";
import { pageMetadata } from "../../../lib/seo";

export const metadata = pageMetadata({
  title: "For Brands",
  description: "Brand discovery and media booking are planned. No unsupported reach claims.",
  path: "/for/brands",
});

export default function ForBrandsPage() {
  return <AudiencePageView page={audiences.brands} />;
}
