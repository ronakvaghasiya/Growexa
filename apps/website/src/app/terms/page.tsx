import { Container } from "@growexa/ui";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Terms of Service",
  description:
    "Draft Growexa terms covering service scope, usage, fees, and marketplace restrictions.",
  path: "/terms",
});

const VERSION = "2026-12-01-draft";

export default function TermsPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container className="max-w-3xl">
        <p className="inline-flex rounded-md bg-warning/15 px-2 py-1 text-xs font-medium text-warning">
          Draft — pending legal review · version {VERSION}
        </p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink">
          Terms of Service
        </h1>
        <p className="mt-4 text-sm text-ink-muted">
          These draft terms describe intended service scope for the Growexa pilot. They do not create
          unapproved settlement, refund, or escrow promises.
        </p>

        <Section title="1. Service scope">
          <p>
            Growexa currently offers agency/business Lead CRM pilot access and related implementation
            services as scoped in a written SOW. Creator/brand SaaS, AI Studio, marketplace booking,
            and Meta-channel automation stay inactive unless explicitly enabled in writing after provider approval.
          </p>
        </Section>

        <Section title="2. Acceptable use">
          <p>
            You may not probe other tenants’ data, abuse enquiry endpoints, attempt unauthorized access,
            or use the service for unlawful spam. We may suspend access for security or abuse reasons.
          </p>
        </Section>

        <Section title="3. Fees & taxes">
          <p>
            Fees are set in the SOW or future approved price list. Public website cards show “On
            inquiry” until founder + CA approval. GST and other taxes are determined per invoice —
            not promised here.
          </p>
        </Section>

        <Section title="4. Marketplace restrictions">
          <p>
            Marketplace discovery, booking, escrow, and payouts are not live. Any future marketplace
            activity will require separate terms. Do not rely on this site for inventory or rates.
          </p>
        </Section>

        <Section title="5. Refunds & settlement">
          <p>
            Refund, chargeback, and settlement policies are <strong className="font-medium text-ink">pending legal review</strong>.
            No refund timeline or guarantee is published on this draft page.
          </p>
        </Section>

        <Section title="6. Changes">
          <p>
            We will version this document when counsel approves a publishable set. Continued use after
            notice of updated terms will be governed by that version once live.
          </p>
        </Section>
      </Container>
    </section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
      <div className="mt-3 text-sm leading-relaxed text-ink-muted">{children}</div>
    </section>
  );
}
