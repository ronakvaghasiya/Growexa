import { Container } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { MarketingPageHero } from "../../components/marketing-page-hero";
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
  return (
    <>
      <MarketingPageHero
        eyebrow="Features"
        title="Automation and ops capabilities that stay honest"
        description="Lead list, pipeline, follow-ups, and multi-client delivery are live paths. AI Studio, channel automation, and marketplace booking stay labeled until activation."
        actions={<CtaLink href="/contact?intent=demo">Book a demo</CtaLink>}
      />
      <section className="py-16 sm:py-20">
        <Container>
          <ul className="grid gap-8 md:grid-cols-2">
            {featuresPageSections.map((section) => (
              <li key={section.title} className="border-t border-border pt-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-semibold text-ink">{section.title}</h2>
                  <StatusBadge availability={section.availability} />
                </div>
                <p className="mt-3 text-sm text-ink-muted">{section.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
