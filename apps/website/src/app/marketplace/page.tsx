import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Marketplace",
  description:
    "Introduction to Growexa creator and regional media discovery. Waitlist only — no live listings.",
  path: "/marketplace",
});

export default function MarketplacePage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="Marketplace"
        title="Creator and regional media discovery — coming later"
        description="Public discovery for creators and regional media is planned. This landing is an introduction only—no listings, rates, reach numbers, or booking flows yet."
        actions={
          <>
            <CtaLink href="/contact?intent=waitlist&segment=brand">Join waitlist</CtaLink>
            <CtaLink href="/for/agencies" variant="outline">
              Agency Lead CRM pilot
            </CtaLink>
          </>
        }
      />
      <section className="py-16 sm:py-20">
        <Container className="max-w-3xl">
          <ul className="space-y-3 border-t border-border pt-8 text-sm text-ink-muted">
            <li>· No invented creator or media inventory</li>
            <li>· No GMV, follower, or engagement metrics</li>
            <li>· Booking remains disabled until marketplace launch</li>
          </ul>
          <Inline className="mt-10">
            <CtaLink href="/contact?intent=demo" variant="outline">
              Book a demo
            </CtaLink>
          </Inline>
        </Container>
      </section>
    </>
  );
}
