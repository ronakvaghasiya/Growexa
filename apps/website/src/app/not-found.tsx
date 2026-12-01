import { Container } from "@growexa/ui";
import { CtaLink } from "../components/cta-link";

export default function NotFound() {
  return (
    <section className="py-24">
      <Container className="max-w-xl text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-brand">404</p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-ink">Page not found</h1>
        <p className="mt-3 text-ink-muted">That route is not published on the public site.</p>
        <div className="mt-8 flex justify-center">
          <CtaLink href="/">Back home</CtaLink>
        </div>
      </Container>
    </section>
  );
}
