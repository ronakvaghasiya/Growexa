import { AudiencePageView } from "../../../components/audience-page";
import { audiences } from "../../../content/audiences";
import { pageMetadata } from "../../../lib/seo";

export const metadata = pageMetadata({
  title: "For Businesses",
  description: "Lead CRM pilot for businesses — inquiry tracking with approval-gated messaging.",
  path: "/for/businesses",
});

export default function ForBusinessesPage() {
  return <AudiencePageView page={audiences.businesses} />;
}
