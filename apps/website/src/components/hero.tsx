import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "./cta-link";
import { ProductDemos } from "./product-demos";

export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_12%,rgba(14,124,116,0.22),transparent_42%),radial-gradient(ellipse_at_88%_8%,rgba(27,107,158,0.16),transparent_40%),linear-gradient(165deg,#f2f5f7_0%,#e8eef3_48%,#dce5ed_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.28] [background-image:linear-gradient(rgba(11,20,32,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(11,20,32,0.05)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_78%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 top-24 h-[360px] w-[360px] rounded-full bg-brand/15 blur-3xl motion-safe:animate-[pulse_9s_ease-in-out_infinite]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 bottom-10 h-[280px] w-[280px] rounded-full bg-accent/12 blur-3xl motion-safe:animate-[pulse_11s_ease-in-out_infinite]"
      />

      <Container className="relative grid min-h-[min(100svh,820px)] items-center gap-12 py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:py-20">
        <div>
          <p className="font-display text-5xl font-semibold tracking-tight text-ink motion-safe:animate-[fade-up_700ms_ease-out] sm:text-6xl lg:text-7xl">
            Growexa
          </p>
          <h1 className="mt-5 max-w-xl font-display text-3xl font-semibold tracking-tight text-ink motion-safe:animate-[fade-up_700ms_ease-out_120ms_both] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
            Create. Automate. Collaborate. Grow.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-muted motion-safe:animate-[fade-up_700ms_ease-out_220ms_both]">
            AI-powered automation, creator collaboration, and Lead CRM in one commercial platform —
            honest availability labels, fail-closed channels until approvals clear.
          </p>
          <Inline className="mt-9 gap-3 motion-safe:animate-[fade-up_700ms_ease-out_320ms_both]">
            <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
            <CtaLink href="/features" variant="outline">
              Explore product
            </CtaLink>
          </Inline>
        </div>
        <div className="motion-safe:animate-[fade-up_800ms_ease-out_280ms_both]">
          <ProductDemos />
        </div>
      </Container>
    </section>
  );
}
