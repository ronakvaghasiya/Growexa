import { Container } from "@growexa/ui";
import { PricingPlans } from "../../components/pricing-plans";
import { pageMetadata } from "../../lib/seo";

export const metadata = pageMetadata({
  title: "Pricing",
  description:
    "Growexa commercial pricing is on inquiry until founder and CA approval. No live checkout.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <section className="py-16 sm:py-20">
      <Container>
        <p className="text-sm font-medium uppercase tracking-wide text-brand">Pricing</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Pricing on inquiry
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-muted">
          Choose the plan shape that matches your segment. Amounts stay “On inquiry” until an approved
          price config exists—then checkout can go live.
        </p>
        <div className="mt-10">
          <PricingPlans />
        </div>
      </Container>
    </section>
  );
}
