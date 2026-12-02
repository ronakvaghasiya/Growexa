import Link from "next/link";
import { Container } from "@growexa/ui";
import { footerNav, SITE_NAME } from "../lib/site";
import { BrandLogo } from "./brand-logo";

function FooterColumn({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="text-sm font-semibold text-white">{title}</p>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="text-sm text-white/55 transition-colors hover:text-white focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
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
    <footer className="mt-auto border-t border-border bg-[#071018] text-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <BrandLogo className="text-white [&_span]:!text-white" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/55">
            Commercial SaaS for CRM, automation, and creator-economy workflows. Live modules activate
            with approvals — never invented readiness.
          </p>
          <p className="mt-4 text-sm text-white/55">
            Contact:{" "}
            <Link href="/contact" className="text-teal-300 underline-offset-2 hover:underline">
              Book a demo
            </Link>
          </p>
        </div>
        <FooterColumn title="Product" items={footerNav.product} />
        <FooterColumn title="Audiences" items={footerNav.audiences} />
        <FooterColumn title="Company" items={footerNav.company} />
        <FooterColumn title="Legal" items={footerNav.legal} />
      </Container>
      <Container className="border-t border-white/10 py-4">
        <p className="text-xs text-white/40">
          © {new Date().getFullYear()} {SITE_NAME}. Marketing surface provisional pending founder
          brand lock.
        </p>
      </Container>
    </footer>
  );
}
