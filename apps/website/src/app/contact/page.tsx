import { Suspense } from "react";
import { Container } from "@growexa/ui";
import { ContactForm } from "../../components/contact-form";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Request a Growexa Lead CRM pilot, demo, or waitlist placement.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-brand">Contact</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Request a pilot or demo
          </h1>
          <p className="mt-4 text-lg text-ink-muted">
            Tell us your segment and problem. Valid enquiries are validated server-side, spam-filtered,
            and persisted via the configured delivery path (local store and/or webhook).
          </p>
          <p className="mt-4 text-sm text-ink-muted">
            No secrets are rendered in the UI. Optional <code>CONTACT_WEBHOOK_URL</code> delivers to
            your ops endpoint when set.
          </p>
        </div>
        <Suspense fallback={<p className="text-sm text-ink-muted">Loading form…</p>}>
          <ContactForm />
        </Suspense>
      </Container>
    </section>
  );
}
