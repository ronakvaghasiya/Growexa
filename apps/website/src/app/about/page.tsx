import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "About",
  description:
    "Growexa mission: agency services plus commercial SaaS for CRM, automation, marketplaces, and growth ops.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container className="max-w-3xl">
        <p className="text-sm font-medium uppercase tracking-wide text-brand">About</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Growexa helps operators turn inquiries into disciplined follow-through
        </h1>
        <div className="mt-8 space-y-5 text-base leading-relaxed text-ink-muted">
          <p>
            Growexa is building a hybrid model: agency-led services for near-term cash and learning,
            then SaaS where product-market fit is proven. The first paid path is Lead CRM for agencies
            and businesses in India.
          </p>
          <p>
            Audiences include agencies, businesses, creators, and brands. Creator and brand product
            shells stay feature-gated until activation. Marketplace GMV and Meta-scale automation are
            documented as commercial scope—not current live offers.
          </p>
          <p>
            This page uses approved-direction copy from the provisional PRD only. We do not invent
            team bios, testimonials, customer logos, or milestones.
          </p>
        </div>
        <Inline className="mt-10">
          <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
          <CtaLink href="/pricing" variant="outline">
            Pricing inquiry
          </CtaLink>
        </Inline>
      </Container>
    </section>
  );
}
