import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "./cta-link";

export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(11,110,106,0.18),_transparent_52%),radial-gradient(ellipse_at_bottom_left,_rgba(61,90,128,0.12),_transparent_48%),linear-gradient(165deg,_#f3f5f7_0%,_#e6eaef_58%,_#dfe6ee_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.22] [background-image:radial-gradient(rgba(15,23,32,0.08)_1px,transparent_1px)] [background-size:20px_20px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-brand/10 blur-3xl motion-safe:animate-[pulse_8s_ease-in-out_infinite]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-16 bottom-0 h-[280px] w-[280px] rounded-full bg-accent/10 blur-3xl motion-safe:animate-[pulse_10s_ease-in-out_infinite]"
      />

      <Container className="relative flex min-h-[min(100svh,760px)] flex-col justify-center py-20 sm:py-24">
        <p className="font-display text-6xl font-semibold tracking-tight text-ink motion-safe:animate-[fade-up_700ms_ease-out] sm:text-7xl lg:text-8xl">
          Growexa
        </p>
        <h1 className="mt-5 max-w-2xl font-display text-3xl font-semibold tracking-tight text-ink motion-safe:animate-[fade-up_700ms_ease-out_120ms_both] sm:text-4xl lg:text-5xl">
          Create. Automate. Collaborate. Grow.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-ink-muted motion-safe:animate-[fade-up_700ms_ease-out_220ms_both]">
          Commercial growth software for agencies and businesses—Lead CRM today, with automation and
          marketplace modules activating as approvals clear.
        </p>
        <Inline className="mt-9 gap-3 motion-safe:animate-[fade-up_700ms_ease-out_320ms_both]">
          <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
          <CtaLink href="/pricing" variant="outline">
            View pricing
          </CtaLink>
        </Inline>
      </Container>
    </section>
  );
}
