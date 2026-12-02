import { Container } from "@growexa/ui";
import { FaqAccordion } from "../../components/faq-accordion";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "FAQ",
  description: "Plans, pricing inquiry, usage, integrations, and cancellation — with pending items labeled.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="FAQ"
        title="Questions we can answer today"
        description="Answers follow provisional business rules. Unknowns stay marked pending—no invented refund or integration promises."
      />
      <section className="py-16 sm:py-20">
        <Container className="max-w-3xl">
          <FaqAccordion />
        </Container>
      </section>
    </>
  );
}
