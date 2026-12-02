import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { PageCtaBand } from "../../components/page-cta-band";
import { Reveal } from "../../components/reveal";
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
        title="Complete automation for teams that need follow-through"
        description="Growexa is a commercial SaaS platform for AI-assisted automation, creator collaboration, and Lead CRM—paired with agency services where hands-on setup still matters."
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
          <Reveal>
            <div className="space-y-5 text-base leading-relaxed text-ink-muted">
              <p>
                Audiences include agencies, businesses, creators, and brands. Creator and brand product
                shells stay feature-gated until activation. Marketplace GMV and Meta-scale automation
                are commercial scope—not current live offers.
              </p>
              <p>
                We do not invent team bios, testimonials, customer logos, partnerships, or milestones.
                Pricing stays on inquiry until list prices are approved.
              </p>
            </div>
          </Reveal>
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
      <PageCtaBand
        title="Talk through a pilot"
        description="Start with agency or business Lead CRM. Everything else stays labeled until it is truly live."
      />
    </>
  );
}
