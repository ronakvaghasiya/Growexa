import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { PageCtaBand } from "../../components/page-cta-band";
import { Reveal } from "../../components/reveal";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Marketplace",
  description:
    "Introduction to Growexa creator and regional media discovery. Waitlist only — no live listings or invented metrics.",
  path: "/marketplace",
});

export default function MarketplacePage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="Marketplace"
        title="Creator and regional media discovery — waitlist only"
        description="Public discovery for creators and regional media is planned. This landing is an introduction only—no listings, rates, reach numbers, or booking flows yet."
        actions={
          <>
            <CtaLink href="/contact?intent=waitlist&segment=brand">Join waitlist</CtaLink>
            <CtaLink href="/for/agencies" variant="outline">
              Agency Lead CRM
            </CtaLink>
          </>
        }
      />
      <section className="py-16 sm:py-20">
        <Container className="max-w-3xl">
          <Reveal>
            <h2 className="font-display text-xl font-semibold text-ink">What you will not see here</h2>
            <ul className="mt-6 space-y-3 border-t border-border pt-6 text-sm text-ink-muted">
              <li className="border-b border-border pb-3">· No invented creator or media inventory</li>
              <li className="border-b border-border pb-3">· No GMV, follower, or engagement metrics</li>
              <li className="border-b border-border pb-3">
                · Booking remains disabled until marketplace launch
              </li>
            </ul>
          </Reveal>
          <Inline className="mt-10">
            <CtaLink href="/contact?intent=demo" variant="outline">
              Book a demo
            </CtaLink>
          </Inline>
        </Container>
      </section>
      <PageCtaBand
        title="Run client work today with Lead CRM"
        description="Marketplace stays gated. Agencies can still pilot multi-client inquiry ops now."
        primaryHref="/for/agencies"
        primaryLabel="For agencies"
        secondaryHref="/contact?intent=waitlist&segment=brand"
        secondaryLabel="Join waitlist"
      />
    </>
  );
}
