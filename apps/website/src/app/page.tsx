import Link from "next/link";
import { Inline } from "@growexa/ui";
import { CtaLink } from "../components/cta-link";
import { FeaturesSection } from "../components/features-section";
import { HomeHero } from "../components/hero";
import { Section } from "../components/section";
import { pageMetadata } from "../lib/seo";

export const metadata = pageMetadata({
  title: "Growexa",
  description:
    "Agency services and commercial SaaS for lead operations, automation, and growth workflows. Create. Automate. Collaborate. Grow.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <HomeHero />

      <Section
        eyebrow="Who it’s for"
        title="Built for agencies and businesses that run on inquiries"
        description="Start with Lead CRM. Creator and brand modules unlock as they go live—labeled clearly until then."
      >
        <div className="grid gap-8 md:grid-cols-2">
          <AudienceTeaser
            href="/for/agencies"
            title="Agencies"
            body="Multi-client workspaces, pipeline hygiene, and reporting basics for delivery teams."
          />
          <AudienceTeaser
            href="/for/businesses"
            title="Businesses"
            body="Inquiry capture, stages, and follow-ups for teams that need operational discipline."
          />
        </div>
      </Section>

      <Section
        className="bg-bg-muted/50"
        eyebrow="How engagements start"
        title="Three steps to productive ops"
        description="Scope the workspace, run real capture → qualify → follow-up, then decide paid fit from usage—not vanity metrics."
      >
        <ol className="grid gap-8 md:grid-cols-3">
          {[
            {
              step: "1",
              title: "Scope",
              body: "Agree segment, seats, and lead volume. Pricing stays on inquiry until list prices are approved.",
            },
            {
              step: "2",
              title: "Operate",
              body: "Run capture → qualify → follow-up inside a tenant-isolated workspace with clear owners.",
            },
            {
              step: "3",
              title: "Review",
              body: "Weekly check-ins on real usage. Convert only when the operational fit is clear.",
            },
          ].map((item) => (
            <li key={item.step} className="border-t border-border pt-4">
              <p className="text-sm font-medium text-brand">Step {item.step}</p>
              <h3 className="mt-2 font-display text-xl font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <FeaturesSection />

      <Section
        eyebrow="Activation gates"
        title="Marketplace and Meta automation activate after approvals"
        description="We document the commercial roadmap without inventing listings, reach, or live channel claims."
      >
        <Inline>
          <CtaLink href="/marketplace" variant="outline">
            Marketplace intro
          </CtaLink>
          <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
        </Inline>
      </Section>
    </>
  );
}

function AudienceTeaser({
  href,
  title,
  body,
}: {
  href: string;
  title: string;
  body: string;
}) {
  return (
    <article className="border-t border-border pt-5">
      <h3 className="font-display text-2xl font-semibold text-ink">{title}</h3>
      <p className="mt-3 text-sm text-ink-muted">{body}</p>
      <Link
        href={href}
        className="mt-4 inline-flex text-sm font-medium text-brand underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Explore {title.toLowerCase()}
      </Link>
    </article>
  );
}
