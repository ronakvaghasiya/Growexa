import { Suspense } from "react";
import { Container } from "@growexa/ui";
import { ContactForm } from "../../components/contact-form";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { JsonLd } from "../../components/json-ld";
import { absoluteUrl, pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description:
    "Book a Growexa demo, request pricing, or join a waitlist for gated modules. Honest next steps only — no fabricated case studies.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact Growexa",
          url: absoluteUrl("/contact"),
          description:
            "Book a product demo or request pricing for Growexa Lead CRM. Waitlists for gated modules.",
          isPartOf: {
            "@type": "WebSite",
            name: "Growexa",
            url: absoluteUrl("/"),
          },
        }}
      />
      <MarketingPageHero
        eyebrow="Contact"
        title="Book a demo or send an enquiry"
        description="Tell us your segment and the problem you’re solving. We’ll follow up with next steps for Lead CRM access, a pricing conversation, or the right waitlist — no fabricated case studies or auto-confirmed calendar slots."
        actions={
          <>
            <CtaLink href="#enquiry-form">Book a demo</CtaLink>
            <CtaLink href="/contact?intent=pricing#enquiry-form" variant="outline">
              Request pricing
            </CtaLink>
          </>
        }
      />
      <section className="py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">What to expect</h2>
            <ul className="mt-6 space-y-3 text-sm text-ink-muted">
              <li className="border-t border-border pt-3">
                Typical reply within one business day
              </li>
              <li className="border-t border-border pt-3">
                Demo requests are human-scheduled — preferred windows are notes, not bookings
              </li>
              <li className="border-t border-border pt-3">
                Pricing stays on inquiry until list prices are approved
              </li>
              <li className="border-t border-border pt-3">
                Meta / marketplace modules stay labeled until activation
              </li>
              <li className="border-t border-border pt-3">
                No invented testimonials, GMV, or inventory claims
              </li>
            </ul>
          </div>
          <div id="enquiry-form">
            <Suspense fallback={<p className="text-sm text-ink-muted">Loading form…</p>}>
              <ContactForm />
            </Suspense>
          </div>
        </Container>
      </section>
    </>
  );
}
