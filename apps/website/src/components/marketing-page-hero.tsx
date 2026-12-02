import type { ReactNode } from "react";
import { Container, Inline } from "@growexa/ui";

/**
 * Brand-first secondary page hero — Growexa is the primary signal before the page headline.
 * Atmosphere matches Graphite Signal (steel/teal gradients); no card chrome in the hero.
 */
export function MarketingPageHero({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(165deg,#f3f5f7_0%,#e6eaef_55%,#dfe6ee_100%),radial-gradient(ellipse_at_top_right,rgba(11,110,106,0.14),transparent_52%),radial-gradient(ellipse_at_bottom_left,rgba(61,90,128,0.1),transparent_48%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.18] [background-image:radial-gradient(rgba(15,23,32,0.07)_1px,transparent_1px)] [background-size:18px_18px]"
      />
      <Container className="relative py-16 sm:py-20">
        <p className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Growexa
        </p>
        {eyebrow ? (
          <p className="mt-4 text-sm font-medium uppercase tracking-wide text-brand">{eyebrow}</p>
        ) : null}
        <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-4 max-w-2xl text-lg text-ink-muted">{description}</p>
        ) : null}
        {actions ? <Inline className="mt-8">{actions}</Inline> : null}
      </Container>
    </section>
  );
}
