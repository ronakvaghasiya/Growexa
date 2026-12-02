import Link from "next/link";
import { Inline } from "@growexa/ui";
import { faqItems } from "../../content/faq";
import { pricingDisclaimer, pricingPlans } from "../../content/pricing";
import { CtaLink } from "../cta-link";
import { FaqAccordion } from "../faq-accordion";
import { Section } from "../section";
import { StatusBadge } from "../status-badge";
import {
  AiStudioDemo,
  AudienceUseCases,
  ConnectedWorkflowDemo,
  CrmPipelineDemo,
  InstagramAutomationDemo,
  WhatsAppAutomationDemo,
} from "./interactive-demos";

const integrations = [
  { name: "Instagram", note: "Approval-gated" },
  { name: "WhatsApp", note: "Approval-gated" },
  { name: "Lead CRM", note: "Live in pilot" },
  { name: "AI Studio", note: "Key-gated" },
  { name: "Marketplace", note: "Activation pending" },
  { name: "Campaigns", note: "In product scope" },
  { name: "Forms / web", note: "Capture path" },
  { name: "CSV export", note: "Org admins" },
];

export function HomeSections() {
  return (
    <>
      <IntegrationsStrip />
      <ManualVsAutomation />
      <InstagramSection />
      <WhatsAppSection />
      <WorkflowSection />
      <AiStudioSection />
      <CrmSection />
      <CreatorMarketplaceSection />
      <RegionalMediaSection />
      <CampaignSection />
      <AudienceSection />
      <OnboardingSection />
      <ProofSection />
      <PricingPreviewSection />
      <FaqPreviewSection />
      <FinalCtaSection />
    </>
  );
}

function IntegrationsStrip() {
  return (
    <Section
      id="integrations"
      eyebrow="Integration ecosystem"
      title="Connect the surfaces you already run — with honest gates"
      description="Growexa maps Instagram, WhatsApp, CRM, Studio, and marketplace into one lattice. Live flips wait on credentials and provider approval."
    >
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {integrations.map((item) => (
          <li
            key={item.name}
            className="group border-t border-border pt-4 transition-colors hover:border-brand"
          >
            <p className="font-display text-lg font-semibold text-ink">{item.name}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-ink-muted">{item.note}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ManualVsAutomation() {
  return (
    <Section
      id="manual-vs-auto"
      className="bg-[#071018] text-white [&_.text-ink]:text-white [&_.text-ink-muted]:text-white/60 [&_.text-brand]:text-teal-300 [&_.border-border]:border-white/15"
      eyebrow="Manual work vs automation"
      title="Stop losing intent in unread threads"
      description="Replace copy-paste follow-ups with a labeled workflow from conversation → lead → task."
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-white/45">Before</p>
          <ul className="mt-4 space-y-3 text-sm text-white/70">
            {[
              "Comments answered late or not at all",
              "DMs scattered across phones and tabs",
              "Leads trapped in spreadsheets",
              "No shared owner or next action",
            ].map((item) => (
              <li key={item} className="border-t border-white/10 pt-3">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-teal-300/80">After</p>
          <ul className="mt-4 space-y-3 text-sm text-white/85">
            {[
              "Keyword triggers fire a personalized reply path",
              "Conversation context stays with the lead",
              "CRM stages show who owns the next step",
              "Channels remain fail-closed until approved",
            ].map((item) => (
              <li key={item} className="border-t border-teal-400/20 pt-3">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

function InstagramSection() {
  return (
    <Section
      id="instagram-demo"
      eyebrow="Instagram automation"
      title="Comment becomes conversation — then a lead"
      description="Simulate the comment → keyword → DM path buyers expect. Live Instagram automation stays approval-dependent."
    >
      <InstagramAutomationDemo />
      <Inline className="mt-8">
        <CtaLink href="/features" variant="outline">
          See automation gates
        </CtaLink>
        <CtaLink href="/contact?intent=demo">Book a walkthrough</CtaLink>
      </Inline>
    </Section>
  );
}

function WhatsAppSection() {
  return (
    <Section
      id="whatsapp-demo"
      className="bg-bg-muted/55"
      eyebrow="WhatsApp automation"
      title="Acknowledge fast. Hand over cleanly."
      description="Illustrative bot-to-human handover for inbound quotes and support — Meta channels remain fail-closed until review clears."
    >
      <WhatsAppAutomationDemo />
    </Section>
  );
}

function WorkflowSection() {
  return (
    <Section
      id="connected-workflow"
      eyebrow="Connected automation workflow"
      title="One lattice from first reply to follow-up"
      description="Original workflow graphic — not a live channel claim. Each node is a product capability with an honest gate."
    >
      <ConnectedWorkflowDemo />
    </Section>
  );
}

function AiStudioSection() {
  return (
    <Section
      id="ai-studio"
      className="bg-bg-muted/40"
      eyebrow="AI Studio"
      title="Draft faster. Ship with human review."
      description="Brief → suggested caption → calendar-ready draft. Live generation requires API keys and credits — never invented usage."
    >
      <AiStudioDemo />
      <Inline className="mt-8">
        <CtaLink href="/for/creators" variant="outline">
          Creator path
        </CtaLink>
      </Inline>
    </Section>
  );
}

function CrmSection() {
  return (
    <Section
      id="lead-crm"
      eyebrow="AI Lead CRM"
      title="Pipeline clarity for teams that live in inquiries"
      description="Move leads across stages with owners and next actions. Board below is simulated — live data appears after sign-in."
    >
      <CrmPipelineDemo />
      <Inline className="mt-8">
        <CtaLink href="/for/agencies" variant="outline">
          Agency Lead CRM
        </CtaLink>
        <CtaLink href="/for/businesses" variant="outline">
          Business path
        </CtaLink>
      </Inline>
    </Section>
  );
}

function CreatorMarketplaceSection() {
  return (
    <Section
      id="creator-marketplace"
      className="bg-bg-muted/55"
      eyebrow="Creator marketplace"
      title="Discover creators without invented reach"
      description="Marketplace discovery and booking are in commercial scope. Listings stay empty until activation — waitlist only."
    >
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <StatusBadge availability="planned" />
          <ul className="mt-6 space-y-4">
            {[
              "Profile shortlists for brands and agencies",
              "Brief and deliverable tracking when live",
              "No fabricated follower counts or GMV",
            ].map((item) => (
              <li key={item} className="border-t border-border pt-4 text-sm text-ink-muted">
                {item}
              </li>
            ))}
          </ul>
          <Inline className="mt-8">
            <CtaLink href="/marketplace">Marketplace intro</CtaLink>
            <CtaLink href="/contact?intent=waitlist&segment=brand" variant="outline">
              Join interest list
            </CtaLink>
          </Inline>
        </div>
        <MarketplacePreview kind="creator" />
      </div>
    </Section>
  );
}

function RegionalMediaSection() {
  return (
    <Section
      id="regional-media"
      eyebrow="Regional media marketplace"
      title="Local media partners, same honest empty state"
      description="Regional print, outdoor, and local digital inventory are part of the roadmap. No listings or rates until marketplace activation."
    >
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <MarketplacePreview kind="media" />
        <div>
          <StatusBadge availability="planned" />
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ink-muted">
            Brands and agencies will shortlist regional placements beside creator inventory — one ops
            surface, no invented inventory counts.
          </p>
          <Inline className="mt-8">
            <CtaLink href="/marketplace" variant="outline">
              Read marketplace intro
            </CtaLink>
          </Inline>
        </div>
      </div>
    </Section>
  );
}

function CampaignSection() {
  return (
    <Section
      id="campaigns"
      className="border-y border-border bg-[#071018] text-white [&_.text-ink]:text-white [&_.text-ink-muted]:text-white/60 [&_.text-brand]:text-teal-300"
      eyebrow="Campaign management"
      title="Brief → deliverable → status — without vanity dashboards"
      description="Campaign ops sit next to CRM and marketplace. Statuses below are illustrative product UI, not live performance data."
    >
      <div className="overflow-hidden rounded-2xl border border-white/12 bg-white/[0.03]">
        <div className="grid grid-cols-[1.2fr_0.8fr_0.8fr] gap-3 border-b border-white/10 px-4 py-3 text-[11px] uppercase tracking-wide text-white/40">
          <span>Campaign</span>
          <span>Stage</span>
          <span>Owner</span>
        </div>
        {[
          { name: "Spring product launch", stage: "Briefing", owner: "Agency" },
          { name: "Regional awareness flight", stage: "Creative", owner: "Brand" },
          { name: "Creator seeding wave", stage: "Delivery", owner: "Ops" },
        ].map((row) => (
          <div
            key={row.name}
            className="grid grid-cols-[1.2fr_0.8fr_0.8fr] gap-3 border-b border-white/8 px-4 py-4 text-sm last:border-b-0"
          >
            <span className="text-white/90">{row.name}</span>
            <span className="text-teal-200/80">{row.stage}</span>
            <span className="text-white/50">{row.owner}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-white/40">Illustrative rows · no live campaign metrics</p>
    </Section>
  );
}

function AudienceSection() {
  return (
    <Section
      id="use-cases"
      eyebrow="Audience use cases"
      title="Same platform. Different jobs."
      description="Switch audiences to see problem → workflow → outcome. Availability stays labeled."
    >
      <AudienceUseCases />
    </Section>
  );
}

function OnboardingSection() {
  return (
    <Section
      id="onboarding"
      className="bg-bg-muted/55"
      eyebrow="Three-step onboarding"
      title="From interest to a working workspace"
      description="Keep advanced workflows simple. Pilot onboarding focuses on CRM first; channels activate after approvals."
    >
      <ol className="grid gap-8 md:grid-cols-3">
        {[
          {
            step: "01",
            title: "Book a demo",
            body: "Share your audience and pipeline pain — we scope Lead CRM first.",
          },
          {
            step: "02",
            title: "Configure workspace",
            body: "Tenant isolation, stages, and owners. No invented seed data in production.",
          },
          {
            step: "03",
            title: "Activate modules",
            body: "Studio, messaging, and marketplace flip only when gates clear.",
          },
        ].map((item) => (
          <li key={item.step} className="border-t border-border pt-5">
            <p className="font-mono text-xs text-brand">{item.step}</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-ink">{item.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{item.body}</p>
          </li>
        ))}
      </ol>
      <Inline className="mt-10">
        <CtaLink href="/contact?intent=demo">Start with a demo</CtaLink>
      </Inline>
    </Section>
  );
}

function ProofSection() {
  return (
    <Section
      id="proof"
      eyebrow="Use cases & proof"
      title="Verified claims only"
      description="We do not invent customer counts, ratings, testimonials, partnerships, or Meta approvals. What is true today:"
    >
      <ul className="grid gap-6 md:grid-cols-3">
        {[
          {
            title: "Lead CRM in pilot",
            body: "Agencies and businesses can run inquiry capture, stages, and follow-ups in tenant-scoped workspaces.",
          },
          {
            title: "Fail-closed integrations",
            body: "Instagram / WhatsApp automation is product-scoped and stays off until provider review and credentials clear.",
          },
          {
            title: "Marketplace intro live",
            body: "Public marketplace page is educational + waitlist. No fabricated listings or GMV.",
          },
        ].map((item) => (
          <li key={item.title} className="border-t border-border pt-5">
            <h3 className="font-display text-xl font-semibold text-ink">{item.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{item.body}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function PricingPreviewSection() {
  const preview = pricingPlans.filter((p) =>
    ["agency-crm", "business-crm", "creator-saas"].includes(p.id),
  );

  return (
    <Section
      id="pricing-preview"
      className="bg-bg-muted/55"
      eyebrow="Pricing preview"
      title="Plans on inquiry — no invented list prices"
      description={pricingDisclaimer}
    >
      <ul className="grid gap-6 lg:grid-cols-3">
        {preview.map((plan) => (
          <li
            key={plan.id}
            className="flex h-full flex-col border border-border bg-bg-elevated p-6"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              {plan.segment}
            </p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-ink">{plan.name}</h3>
            <p className="mt-3 flex-1 text-sm text-ink-muted">{plan.summary}</p>
            <p className="mt-6 font-display text-3xl font-semibold text-ink">On inquiry</p>
            <CtaLink href={plan.ctaHref} className="mt-6 w-full justify-center" size="md">
              {plan.ctaLabel}
            </CtaLink>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-ink-muted">
        Full plan matrix:{" "}
        <Link href="/pricing" className="font-medium text-brand underline-offset-2 hover:underline">
          Pricing
        </Link>
      </p>
    </Section>
  );
}

function FaqPreviewSection() {
  return (
    <Section
      id="faqs"
      eyebrow="FAQs"
      title="Straight answers on plans, channels, and gates"
      description="Clear answers on plans, channels, and gates. No fake SLAs. Full FAQ lives on its own page."
      narrow
    >
      <FaqAccordion />
      <p className="mt-6 text-sm text-ink-muted">
        {faqItems.length} published questions · full page:{" "}
        <Link href="/faq" className="font-medium text-brand underline-offset-2 hover:underline">
          FAQ
        </Link>
      </p>
    </Section>
  );
}

function FinalCtaSection() {
  return (
    <section className="relative overflow-hidden border-t border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_0%,rgba(14,124,116,0.25),transparent_50%),linear-gradient(165deg,#071018,#0f2430_55%,#12303a)]"
      />
      <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-24">
        <p className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Growexa
        </p>
        <h2 className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl">
          Create. Automate. Collaborate. Grow.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base text-white/65">
          Book a demo for Lead CRM today. Studio, messaging, and marketplace activate with
          approvals — never invented readiness.
        </p>
        <Inline className="mt-9 justify-center gap-3">
          <CtaLink href="/contact?intent=demo">Book a demo</CtaLink>
          <CtaLink
            href="/features"
            variant="outline"
            className="border-white/25 bg-transparent text-white hover:bg-white/10"
          >
            Explore product
          </CtaLink>
        </Inline>
      </div>
    </section>
  );
}

function MarketplacePreview({ kind }: { kind: "creator" | "media" }) {
  const rows =
    kind === "creator"
      ? [
          { title: "Creator profile", meta: "Empty until activation" },
          { title: "Niche & region", meta: "Filters reserved" },
          { title: "Campaign fit", meta: "No invented scores" },
        ]
      : [
          { title: "Local placement", meta: "Inventory gated" },
          { title: "Region pack", meta: "Waitlist only" },
          { title: "Flight window", meta: "No live rates" },
        ];

  return (
    <div className="rounded-2xl border border-border bg-bg-elevated p-5 shadow-[0_24px_50px_-40px_rgba(11,20,32,0.55)]">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
        Illustrative preview
      </p>
      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <li
            key={row.title}
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-bg px-4 py-3"
          >
            <div>
              <p className="text-sm font-medium text-ink">{row.title}</p>
              <p className="text-xs text-ink-muted">{row.meta}</p>
            </div>
            <span className="h-8 w-8 rounded-full border border-dashed border-border" aria-hidden />
          </li>
        ))}
      </ul>
    </div>
  );
}
