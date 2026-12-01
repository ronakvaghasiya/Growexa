import { AudiencePageView } from "../../../components/audience-page";
import { audiences } from "../../../content/audiences";
import { pageMetadata } from "../../../lib/seo";

export const metadata = pageMetadata({
  title: "For Agencies",
  description: "Multi-client Lead CRM pilot for agencies — workspaces, reporting, and ops hygiene.",
  path: "/for/agencies",
});

export default function ForAgenciesPage() {
  return <AudiencePageView page={audiences.agencies} />;
}
