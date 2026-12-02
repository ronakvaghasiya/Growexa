import { Container } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { PricingPlans } from "../../components/pricing-plans";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Pricing",
  description:
    "Growexa commercial pricing is on inquiry until founder and CA approval. No live checkout.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="Pricing"
        title="Plans that match how you operate"
        description="Choose the plan shape for your segment. Amounts stay on inquiry until an approved price config exists—then checkout can go live. No invented list prices."
        actions={
          <>
            <CtaLink href="/contact?intent=pricing">Request pricing</CtaLink>
            <CtaLink href="/contact?intent=demo" variant="outline">
              Book a demo
            </CtaLink>
          </>
        }
      />
      <section className="py-16 sm:py-20">
        <Container>
          <PricingPlans />
        </Container>
      </section>
    </>
  );
}
