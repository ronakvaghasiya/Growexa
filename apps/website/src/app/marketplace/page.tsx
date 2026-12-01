import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Marketplace",
  description:
    "Introduction to Growexa creator and regional media discovery. Waitlist only — no live listings.",
  path: "/marketplace",
});

export default function MarketplacePage() {
  return (
    <section className="py-16 sm:py-20">
      <Container className="max-w-3xl">
        <p className="text-sm font-medium uppercase tracking-wide text-brand">Marketplace</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Creator and regional media discovery — coming later
        </h1>
        <p className="mt-4 text-lg text-ink-muted">
          Growexa plans public discovery for creators and regional media. This landing is an introduction only.
          There are no listings, rates, reach numbers, or booking flows yet.
        </p>
        <ul className="mt-8 space-y-3 text-sm text-ink-muted">
          <li>· No invented creator or media inventory</li>
          <li>· No GMV, follower, or engagement metrics</li>
          <li>· Booking remains disabled until marketplace launch</li>
        </ul>
        <Inline className="mt-10">
          <CtaLink href="/contact?intent=waitlist&segment=brand">Join waitlist</CtaLink>
          <CtaLink href="/for/agencies" variant="outline">
            Agency Lead CRM pilot
          </CtaLink>
        </Inline>
      </Container>
    </section>
  );
}
