import { Suspense } from "react";
import { Container } from "@growexa/ui";
import { ContactForm } from "../../components/contact-form";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Book a Growexa demo or join a waitlist for gated product modules.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-brand">Contact</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Book a demo
          </h1>
          <p className="mt-4 text-lg text-ink-muted">
            Tell us your segment and the problem you’re solving. We’ll follow up with next steps for
            Lead CRM access or the right waitlist.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-ink-muted">
            <li>· Typical reply within one business day</li>
            <li>· Pricing stays on inquiry until list prices are approved</li>
            <li>· No fabricated case studies or inventable inventory claims</li>
          </ul>
        </div>
        <Suspense fallback={<p className="text-sm text-ink-muted">Loading form…</p>}>
          <ContactForm />
        </Suspense>
      </Container>
    </section>
  );
}
