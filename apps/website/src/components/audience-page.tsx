import { Container, Inline } from "@growexa/ui";
import type { AudiencePage as AudienceContent } from "../content/audiences";
import { CtaLink } from "./cta-link";
import { StatusBadge } from "./status-badge";

export function AudiencePageView({ page }: { page: AudienceContent }) {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(165deg,#f3f5f7_0%,#e6eaef_55%,#dfe6ee_100%),radial-gradient(ellipse_at_top_right,rgba(11,110,106,0.12),transparent_50%)]"
        />
        <Container className="relative py-16 sm:py-20">
          <p className="text-sm font-medium uppercase tracking-wide text-brand">{page.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            {page.title}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-muted">{page.problem}</p>
          <p className="mt-4 max-w-2xl text-base text-ink">{page.offer}</p>
          <Inline className="mt-8">
            <CtaLink href={page.ctaHref}>{page.ctaLabel}</CtaLink>
            <CtaLink href="/pricing" variant="outline">
              Pricing inquiry
            </CtaLink>
          </Inline>
          {page.gatedNote ? (
            <p className="mt-6 max-w-2xl text-sm text-ink-muted">{page.gatedNote}</p>
          ) : null}
        </Container>
      </section>

      <section className="py-16">
        <Container>
          <h2 className="font-display text-2xl font-semibold text-ink">Outcomes we optimize for</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {page.outcomes.map((outcome) => (
              <li key={outcome} className="border-t border-border pt-4 text-sm text-ink-muted">
                {outcome}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="border-t border-border py-16">
        <Container>
          <h2 className="font-display text-2xl font-semibold text-ink">Capabilities</h2>
          <ul className="mt-8 grid gap-8 md:grid-cols-3">
            {page.features.map((feature) => (
              <li key={feature.title}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold text-ink">{feature.title}</h3>
                  <StatusBadge availability={feature.availability} />
                </div>
                <p className="mt-3 text-sm text-ink-muted">{feature.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
