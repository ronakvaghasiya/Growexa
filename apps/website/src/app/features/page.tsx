import { Container } from "@growexa/ui";
import { CapabilityMarquee } from "../../components/capability-marquee";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
import { PageCtaBand } from "../../components/page-cta-band";
import { Reveal } from "../../components/reveal";
import { StatusBadge } from "../../components/status-badge";
import { featuresPageSections } from "../../content/features";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Features",
  description:
    "Lead CRM, pipeline, follow-ups, agency workspaces, and approval-gated automation on Growexa.",
  path: "/features",
});

export default function FeaturesPage() {
  const live = featuresPageSections.filter((s) => s.availability === "pilot");
  const gated = featuresPageSections.filter((s) => s.availability === "planned");

  return (
    <>
      <MarketingPageHero
        eyebrow="Features"
        title="Capabilities with honest availability labels"
        description="Lead list, pipeline, follow-ups, and multi-client delivery are the live paths. AI Studio, channel automation, and marketplace booking stay labeled until activation."
        actions={
          <>
            <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
            <CtaLink href="/pricing" variant="outline">
              Pricing inquiry
            </CtaLink>
          </>
        }
      />
      <CapabilityMarquee />
      <section className="py-16 sm:py-20">
        <Container>
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-ink">Live paths</h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-muted">
              Ready for pilot conversations — real CRM write paths, not mock dashboards.
            </p>
          </Reveal>
          <ul className="mt-8 grid gap-8 md:grid-cols-2">
            {live.map((section, index) => (
              <Reveal key={section.title} delayMs={index * 70}>
                <li className="border-t border-border pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold text-ink">{section.title}</h3>
                    <StatusBadge availability={section.availability} />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">{section.body}</p>
                </li>
              </Reveal>
            ))}
          </ul>

          <Reveal className="mt-16">
            <h2 className="font-display text-2xl font-semibold text-ink">Approval-gated</h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-muted">
              In commercial scope — surfaces stay empty or fail-closed until keys and approvals.
            </p>
          </Reveal>
          <ul className="mt-8 grid gap-8 md:grid-cols-2">
            {gated.map((section, index) => (
              <Reveal key={section.title} delayMs={index * 70}>
                <li className="border-t border-border pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold text-ink">{section.title}</h3>
                    <StatusBadge availability={section.availability} />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">{section.body}</p>
                </li>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>
      <PageCtaBand
        title="See Lead CRM in a live demo"
        description="Walk through capture → pipeline → follow-ups with your segment. No invented GMV or Meta-live promises."
      />
    </>
  );
}
