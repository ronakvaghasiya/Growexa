import type { AudiencePage as AudienceContent } from "../content/audiences";
import { Container } from "@growexa/ui";
import { CtaLink } from "./cta-link";
import { MarketingPageHero } from "./marketing-page-hero";
import { PageCtaBand } from "./page-cta-band";
import { Reveal } from "./reveal";
import { StatusBadge } from "./status-badge";

export function AudiencePageView({ page }: { page: AudienceContent }) {
  return (
    <>
      <MarketingPageHero
        eyebrow={page.eyebrow}
        title={page.title}
        description={page.problem}
        supporting={page.offer}
        actions={
          <>
            <CtaLink href={page.ctaHref}>{page.ctaLabel}</CtaLink>
            <CtaLink href="/pricing" variant="outline">
              Pricing inquiry
            </CtaLink>
          </>
        }
      />
      {page.gatedNote ? (
        <div className="border-b border-border bg-bg-muted/40">
          <Container className="py-3">
            <p className="text-sm text-ink-muted">{page.gatedNote}</p>
          </Container>
        </div>
      ) : null}

      <section className="py-16">
        <Container>
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-ink">Outcomes we optimize for</h2>
          </Reveal>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {page.outcomes.map((outcome, index) => (
              <Reveal key={outcome} delayMs={index * 60}>
                <li className="border-t border-border pt-4 text-sm leading-relaxed text-ink-muted">
                  {outcome}
                </li>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      <section className="border-t border-border bg-bg-muted/40 py-16">
        <Container>
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-ink">Capabilities</h2>
          </Reveal>
          <ul className="mt-8 grid gap-8 md:grid-cols-3">
            {page.features.map((feature, index) => (
              <Reveal key={feature.title} delayMs={index * 70}>
                <li>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-lg font-semibold text-ink">{feature.title}</h3>
                    <StatusBadge availability={feature.availability} />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">{feature.body}</p>
                </li>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      <PageCtaBand
        title={`Ready to talk ${page.eyebrow.replace(/^For\s+/i, "").toLowerCase()} workflows?`}
        description="Tell us your segment and the outcome you need. Pricing stays on inquiry — no invented list rates."
        primaryHref={page.ctaHref}
        primaryLabel={page.ctaLabel}
      />
    </>
  );
}
