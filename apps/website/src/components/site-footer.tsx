import Link from "next/link";
import { Container } from "@growexa/ui";
import { footerNav, SITE_NAME } from "../lib/site";
import { BrandLogo } from "./brand-logo";

function FooterColumn({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="text-sm text-ink-muted transition-colors hover:text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-bg-muted/60">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <BrandLogo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-muted">
            Commercial SaaS for CRM, automation, and creator-economy workflows. Live modules activate
            with approvals—never invented readiness.
          </p>
          <p className="mt-4 text-sm text-ink-muted">
            Contact:{" "}
            <Link href="/contact" className="text-brand underline-offset-2 hover:underline">
              Book a demo
            </Link>
          </p>
        </div>
        <FooterColumn title="Product" items={footerNav.product} />
        <FooterColumn title="Audiences" items={footerNav.audiences} />
        <FooterColumn title="Company" items={footerNav.company} />
        <FooterColumn title="Legal" items={footerNav.legal} />
      </Container>
      <Container className="border-t border-border py-4">
        <p className="text-xs text-ink-muted">
          © {new Date().getFullYear()} {SITE_NAME}. Marketing surface provisional pending founder
          brand lock.
        </p>
      </Container>
    </footer>
  );
}
