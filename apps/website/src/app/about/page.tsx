import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "About",
  description:
    "Growexa mission: agency services plus commercial SaaS for CRM, automation, marketplaces, and growth ops.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="About"
        title="Operators who need disciplined follow-through"
        description="Agency-led services for near-term cash and learning, then SaaS where product-market fit is proven. Lead CRM is the first paid path for agencies and businesses in India."
        actions={
          <>
            <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
            <CtaLink href="/pricing" variant="outline">
              Pricing inquiry
            </CtaLink>
          </>
        }
      />

      <section className="py-16 sm:py-20">
        <Container className="max-w-3xl">
          <div className="space-y-5 text-base leading-relaxed text-ink-muted">
            <p>
              Audiences include agencies, businesses, creators, and brands. Creator and brand product
              shells stay feature-gated until activation. Marketplace GMV and Meta-scale automation
              are documented as commercial scope—not current live offers.
            </p>
            <p>
              This page uses approved-direction copy from the provisional PRD only. We do not invent
              team bios, testimonials, customer logos, or milestones.
            </p>
          </div>
          <Inline className="mt-10">
            <CtaLink href="/for/agencies" variant="outline">
              Agency Lead CRM
            </CtaLink>
            <CtaLink href="/features" variant="outline">
              Features
            </CtaLink>
          </Inline>
        </Container>
      </section>
    </>
  );
}
