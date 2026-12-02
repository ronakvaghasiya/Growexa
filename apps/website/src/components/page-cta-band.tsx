import type { ReactNode } from "react";
import { Container, Inline } from "@growexa/ui";
import { CtaLink } from "./cta-link";

/**
 * Dark conversion band for secondary marketing pages — one job, honest CTAs.
 */
export function PageCtaBand({
  title,
  description,
  primaryHref = "/contact?intent=demo",
  primaryLabel = "Book a demo",
  secondaryHref = "/pricing",
  secondaryLabel = "Pricing inquiry",
  children,
}: {
  title: string;
  description?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-t border-border bg-[#071018] text-white">
      <Container className="py-14 sm:py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
          {description ? (
            <p className="mt-3 text-base leading-relaxed text-white/60">{description}</p>
          ) : null}
        </div>
        {children ? (
          <div className="mt-8">{children}</div>
        ) : (
          <Inline className="mt-8">
            <CtaLink href={primaryHref}>{primaryLabel}</CtaLink>
            <CtaLink
              href={secondaryHref}
              variant="outline"
              className="border-white/25 bg-transparent text-white hover:bg-white/10"
            >
              {secondaryLabel}
            </CtaLink>
          </Inline>
        )}
      </Container>
    </section>
  );
}
