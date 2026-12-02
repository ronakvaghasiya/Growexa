import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "./cta-link";

export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(11,110,106,0.16),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(61,90,128,0.10),_transparent_50%),linear-gradient(180deg,_#f3f5f7_0%,_#e6eaef_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.28] [background-image:radial-gradient(rgba(15,23,32,0.07)_1px,transparent_1px)] [background-size:18px_18px]"
      />

      <Container className="relative grid min-h-[min(100svh,820px)] items-center gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
        <div>
          <p className="font-display text-5xl font-semibold tracking-tight text-ink sm:text-6xl lg:text-7xl">
            Growexa
          </p>
          <h1 className="mt-4 max-w-xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Create. Automate. Collaborate. Grow.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-ink-muted">
            Agency services and SaaS tools for lead operations, automation, and creator-economy workflows—shipped honestly, activated with approvals.
          </p>
          <Inline className="mt-8 gap-3">
            <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
            <CtaLink href="/features" variant="outline">
              Explore features
            </CtaLink>
          </Inline>
        </div>

        <div
          className="relative min-h-[280px] overflow-hidden rounded-lg border border-border bg-bg-elevated/90 p-5 sm:min-h-[320px]"
          aria-label="Illustrative product preview"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Illustrative preview — not live data
          </p>
          <div className="mt-4 space-y-3">
            <PreviewRow label="New inquiry" stage="New" owner="Unassigned" />
            <PreviewRow label="Agency follow-up" stage="Contacted" owner="Ops" />
            <PreviewRow label="Qualified opportunity" stage="Qualified" owner="Owner" />
          </div>
          <p className="mt-6 text-sm text-ink-muted">
            Pipeline stages and owners are examples for layout only. Production tenants start empty.
          </p>
        </div>
      </Container>
    </section>
  );
}

function PreviewRow({
  label,
  stage,
  owner,
}: {
  label: string;
  stage: string;
  owner: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg px-3 py-3 transition-colors duration-200 hover:bg-bg-muted/60">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-xs text-ink-muted">Owner · {owner}</p>
      </div>
      <span className="rounded-md bg-bg-muted px-2 py-1 text-xs font-medium text-ink">{stage}</span>
    </div>
  );
}
