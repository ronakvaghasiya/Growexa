import { Container } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { PageCtaBand } from "../../components/page-cta-band";
import { PricingPlans } from "../../components/pricing-plans";
import { loadPricingCatalog } from "../../lib/pricing-catalog";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Pricing",
  description:
    "Growexa draft pricing is on inquiry until founder and CA approval. No live checkout or invented list prices.",
  path: "/pricing",
});

export default async function PricingPage() {
  const catalog = await loadPricingCatalog();

  return (
    <>
      <MarketingPageHero
        eyebrow="Pricing"
        title="Plan shapes — amounts on inquiry"
        description="Choose the plan shape for your segment. Amounts stay on inquiry until an approved price config exists—then checkout can go live. No invented list prices on this page or the homepage."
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
          <PricingPlans
            plans={catalog.plans}
            disclaimer={catalog.disclaimer}
            anyPricesApproved={catalog.anyPricesApproved}
            sourceLabel={catalog.source}
          />
        </Container>
      </section>
      <PageCtaBand
        title="Need a scoped pilot quote?"
        description="Share your segment, seat estimate, and timeline. We reply with next steps — not fabricated INR rates."
        primaryHref="/contact?intent=pricing"
        primaryLabel="Request pricing"
        secondaryHref="/contact?intent=demo"
        secondaryLabel="Book a demo"
      />
    </>
  );
}
