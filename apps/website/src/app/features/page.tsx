import { Container } from "@growexa/ui";
import { CtaLink } from "../../components/cta-link";
import { StatusBadge } from "../../components/status-badge";
import { featuresPageSections } from "../../content/features";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Features",
  description: "Lead CRM, pipeline, follow-ups, and agency workspaces for the Growexa pilot.",
  path: "/features",
});

export default function FeaturesPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container>
        <p className="text-sm font-medium uppercase tracking-wide text-brand">Features</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Lead CRM and growth operations capabilities
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-muted">
          Focused on lead list, pipeline, follow-ups, and agency multi-client delivery—not AI Studio or marketplace booking.
        </p>
        <ul className="mt-12 grid gap-8 md:grid-cols-2">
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
        <div className="mt-12">
          <CtaLink href="/contact?intent=demo">Request a demo</CtaLink>
        </div>
      </Container>
    </section>
  );
}
