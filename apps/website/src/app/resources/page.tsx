import { Container } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { PageCtaBand } from "../../components/page-cta-band";
import { Reveal } from "../../components/reveal";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Resources",
  description:
    "Lead CRM pilot checklist and prep materials. No fabricated metrics or case studies.",
  path: "/resources",
});

const checklist = [
  {
    title: "Current state",
    items: [
      "List every inbound channel (IG, WA, web form, phone, referral)",
      "Note where each lead lives after 48 hours",
      "Estimate leads/week — your number only",
      "Name who owns follow-up today",
    ],
  },
  {
    title: "Fit for a pilot",
    items: [
      "Willing to use a shared pipeline (not Auto-DM alone)",
      "Can dedicate at least one operator for training",
      "Accept that Meta/marketplace features may stay gated",
      "Ready for discovery → scoped SOW (pricing on inquiry)",
    ],
  },
  {
    title: "Data readiness",
    items: [
      "Export or list of open inquiries (CSV/sheet OK)",
      "Consent posture for storing lead PII in a CRM",
      "Decide a pilot window (14–30 days typical)",
    ],
  },
];

export default function ResourcesPage() {
  return (
    <>
      <MarketingPageHero
        eyebrow="Resources"
        title="Lead CRM pilot checklist"
        description="A prep sheet for agencies and businesses. Honest scope—no promised ROI, testimonials, or invented benchmarks."
        actions={
          <>
            <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
            <CtaLink href="/contact?intent=resources" variant="outline">
              Email me this checklist
            </CtaLink>
          </>
        }
      />
      <section className="py-16 sm:py-20">
        <Container className="max-w-3xl">
          <div className="space-y-10">
            {checklist.map((group, index) => (
              <Reveal key={group.title} delayMs={index * 60}>
                <h2 className="font-display text-xl font-semibold text-ink">{group.title}</h2>
                <ul className="mt-4 space-y-3">
                  {group.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-ink-muted">
                      <span
                        aria-hidden
                        className="mt-1 inline-block h-4 w-4 shrink-0 rounded-sm border border-border bg-bg-elevated"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}

            <Reveal>
              <div className="border-t border-border pt-8">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Write your success definition
                </h2>
                <p className="mt-3 text-sm text-ink-muted">
                  Pick one to three measurable outcomes with a baseline method—for example “all new web
                  inquiries land in CRM within one business day.” Skip vanity percentages without
                  measurement.
                </p>
              </div>
            </Reveal>

            <p className="text-xs text-ink-muted">
              “Email me this checklist” opens the contact form with consent required. We do not
              auto-send marketing without opt-in tooling and approval.
            </p>
          </div>
        </Container>
      </section>
      <PageCtaBand
        title="Bring your checklist to a demo"
        description="We’ll map your inbound channels to Lead CRM stages — without inventing conversion rates."
      />
    </>
  );
}
