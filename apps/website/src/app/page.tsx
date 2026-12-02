import Link from "next/link";
import { Inline } from "@growexa/ui";
import { CtaLink } from "../components/cta-link";
import { FeaturesSection } from "../components/features-section";
import { HomeHero } from "../components/hero";
import { AutomationLattice, CrmBoardIllustration } from "../components/illustrations";
import { Section } from "../components/section";
import { pageMetadata } from "../lib/seo";

export const metadata = pageMetadata({
  title: "Growexa",
  description:
    "AI-powered automation, creator collaboration, and Lead CRM for agencies and businesses. Create. Automate. Collaborate. Grow.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <HomeHero />

      <Section
        eyebrow="Who it’s for"
        title="One platform. Audience-specific paths."
        description="Agencies and businesses run Lead CRM today. Creator and brand modules stay labeled until activation—no invented readiness claims."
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
          <AudienceTeaser
            href="/for/creators"
            title="Creators"
            body="Studio tooling and collaboration workflows—generation stays key-gated until live."
          />
          <AudienceTeaser
            href="/for/brands"
            title="Brands"
            body="Creator discovery and campaign ops with honest empty states until marketplace activation."
          />
        </div>
      </Section>

      <Section
        className="bg-bg-muted/55"
        eyebrow="Automation lattice"
        title="From comment to CRM without the vanity metrics"
        description="Original workflow graphics show how capture, qualify, and follow-up connect. Channel automations remain approval-dependent."
      >
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <AutomationLattice className="motion-safe:animate-[fade-up_700ms_ease-out]" />
          <div>
            <h3 className="font-display text-2xl font-semibold text-ink">Operate the loop</h3>
            <ol className="mt-6 space-y-5">
              {[
                {
                  step: "1",
                  title: "Capture",
                  body: "Route inquiries from forms and approved channels into a tenant-scoped inbox.",
                },
                {
                  step: "2",
                  title: "Qualify",
                  body: "Stage owners, next actions, and notes stay visible—no fake conversion dashboards.",
                },
                {
                  step: "3",
                  title: "Follow up",
                  body: "Reminders and handoffs keep the pipeline moving for the people running ops.",
                },
              ].map((item) => (
                <li key={item.step} className="border-t border-border pt-4">
                  <p className="text-sm font-medium text-brand">Step {item.step}</p>
                  <p className="mt-1 font-display text-xl font-semibold text-ink">{item.title}</p>
                  <p className="mt-2 text-sm text-ink-muted">{item.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      <Section
        eyebrow="Lead CRM preview"
        title="Pipeline clarity for teams that live in inquiries"
        description="Illustrative board only—live data appears after you sign in to a configured workspace."
      >
        <CrmBoardIllustration className="mx-auto max-w-3xl" />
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
    <article className="group border-t border-border pt-5 transition-colors">
      <h3 className="font-display text-2xl font-semibold text-ink">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">{body}</p>
      <Link
        href={href}
        className="mt-4 inline-flex text-sm font-medium text-brand underline-offset-2 transition-colors hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Explore {title.toLowerCase()}
      </Link>
    </article>
  );
}
