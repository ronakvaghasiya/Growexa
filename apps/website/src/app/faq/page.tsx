import { Container } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { FaqAccordion } from "../../components/faq-accordion";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { PageCtaBand } from "../../components/page-cta-band";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "FAQ",
  description:
    "Plans, pricing inquiry, usage, integrations, and cancellation — with pending items labeled honestly.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="FAQ"
        title="Questions we can answer today"
        description="Answers follow provisional business rules. Unknowns stay marked pending—no invented refund or integration promises."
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
          <FaqAccordion />
        </Container>
      </section>
      <PageCtaBand
        title="Still deciding?"
        description="Ask for a demo scoped to agency or business Lead CRM. Waitlists cover gated creator and brand modules."
      />
    </>
  );
}
