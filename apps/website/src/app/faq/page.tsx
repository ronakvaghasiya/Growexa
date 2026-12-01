import { Container } from "@growexa/ui";
import { FaqAccordion } from "../../components/faq-accordion";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "FAQ",
  description: "Plans, pricing inquiry, usage, integrations, and cancellation — with pending items labeled.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container className="max-w-3xl">
        <p className="text-sm font-medium uppercase tracking-wide text-brand">FAQ</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Questions we can answer today
        </h1>
        <p className="mt-4 text-lg text-ink-muted">
          Answers follow provisional business rules. Unknowns stay marked pending—no invented refund or
          integration promises.
        </p>
        <div className="mt-10">
          <FaqAccordion />
        </div>
      </Container>
    </section>
  );
}
