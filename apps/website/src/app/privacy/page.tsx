import { Container } from "@growexa/ui";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description: "Draft Growexa privacy policy describing data categories, retention, processors, and rights.",
  path: "/privacy",
});

const VERSION = "2026-12-01-draft";

export default function PrivacyPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container className="max-w-3xl prose-like">
        <p className="inline-flex rounded-md bg-warning/15 px-2 py-1 text-xs font-medium text-warning">
          Draft — pending legal approval · version {VERSION}
        </p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink">
          Privacy Policy
        </h1>
        <p className="mt-4 text-sm text-ink-muted">
          This draft reflects actual and intended processing for the Growexa public site and Lead CRM
          pilot. It does not claim GDPR/SOC2 certification or other unsupported compliance badges.
        </p>

        <Section title="1. Data categories">
          <ul>
            <li>Identity & contact: name, email, phone (from enquiry / account forms)</li>
            <li>Organization & role metadata for pilot tenants</li>
            <li>Lead CRM records created by tenant users (notes, stages, assignments)</li>
            <li>Technical logs: timestamps, coarse request metadata, auth events</li>
          </ul>
        </Section>

        <Section title="2. Purposes">
          <p>
            Respond to pilot/demo enquiries; operate authenticated Lead CRM tenants; secure accounts;
            improve reliability. We do not sell personal data.
          </p>
        </Section>

        <Section title="3. Processors">
          <ul>
            <li>Hosting / application runtime for the marketing and app surfaces</li>
            <li>Supabase (auth + Postgres) when provisioned for a deployment</li>
            <li>Optional enquiry webhook endpoint configured by operators</li>
          </ul>
          <p className="mt-3">Exact subprocessors will be listed after production vendor lock-in.</p>
        </Section>

        <Section title="4. Retention">
          <p>
            Marketing enquiries: retained for follow-up and abuse prevention (proposed 24 months unless
            deleted earlier on request). Tenant CRM data: retained while the organization is active;
            export available to org admins; deletion/disable follows admin procedures without erasing
            required audit history where legally needed.
          </p>
        </Section>

        <Section title="5. Rights">
          <p>
            Subject to applicable law, you may request access, correction, or deletion of enquiry data
            via the Contact form. Tenant users exercise rights through their organization admin.
            Response timelines pending legal policy finalization.
          </p>
        </Section>

        <Section title="6. Contact">
          <p>
            Privacy questions: use <a href="/contact">/contact</a> with intent “general”. This draft
            will be replaced after counsel review.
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
      <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink-muted [&_a]:text-brand [&_a]:underline-offset-2 hover:[&_a]:underline [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}
