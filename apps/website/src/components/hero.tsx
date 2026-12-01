import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "./cta-link";

export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(15,107,92,0.18),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(196,92,38,0.12),_transparent_50%),linear-gradient(180deg,_#f7f6f2_0%,_#eceae4_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(rgba(20,32,27,0.08)_1px,transparent_1px)] [background-size:18px_18px]"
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
            Agency services and Lead CRM for the pilot path—honest tooling without marketplace or Meta-scale promises.
          </p>
          <Inline className="mt-8 gap-3">
            <CtaLink href="/contact?intent=pilot">Request pilot</CtaLink>
            <CtaLink href="/features" variant="outline">
              See Lead CRM
            </CtaLink>
          </Inline>
        </div>

        <div
          className="relative min-h-[280px] overflow-hidden rounded-lg border border-border bg-bg-elevated/80 p-5 shadow-sm backdrop-blur sm:min-h-[320px]"
          aria-label="Illustrative product preview"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Illustrative preview — not live data
          </p>
          <div className="mt-4 space-y-3">
            <PreviewRow label="New inquiry" stage="New" owner="Unassigned" />
            <PreviewRow label="Agency follow-up" stage="Contacted" owner="Ops" />
            <PreviewRow label="Pilot qualified" stage="Qualified" owner="Founder" />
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
    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg px-3 py-3">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-xs text-ink-muted">Owner · {owner}</p>
      </div>
      <span className="rounded-md bg-bg-muted px-2 py-1 text-xs font-medium text-ink">{stage}</span>
    </div>
  );
}
