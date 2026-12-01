"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Button, Container, Inline, cn } from "@growexa/ui";
import { loginUrl, primaryNav, secondaryNav, SITE_NAME } from "../lib/site";
import { CtaLink } from "./cta-link";

function NavLink({
  href,
  label,
  onNavigate,
}: {
  href: string;
  label: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/" && pathname.startsWith(href));
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-md px-2 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
        active ? "bg-bg-muted text-ink" : "text-ink-muted hover:text-ink",
      )}
    >
      {label}
    </Link>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-bg/90 backdrop-blur">
      <Container className="flex h-14 items-center justify-between gap-4">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {SITE_NAME}
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {primaryNav.map((item) => (
            <NavLink key={item.href} href={item.href} label={item.label} />
          ))}
        </nav>

        <Inline className="hidden lg:flex">
          <CtaLink href={loginUrl} variant="ghost" size="md" external>
            Log in
          </CtaLink>
          <CtaLink href="/contact?intent=pilot" size="md">
            Request pilot
          </CtaLink>
        </Inline>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="lg:hidden"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          Menu
        </Button>
      </Container>

      {open ? (
        <div id={panelId} className="border-t border-border bg-bg-elevated lg:hidden">
          <Container className="flex flex-col gap-6 py-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink">Navigation</p>
              <Button ref={closeRef} type="button" variant="ghost" size="sm" onClick={close}>
                Close
              </Button>
            </div>
            <nav aria-label="Mobile primary" className="flex flex-col gap-1">
              {primaryNav.map((item) => (
                <NavLink key={item.href} href={item.href} label={item.label} onNavigate={close} />
              ))}
            </nav>
            <nav aria-label="More" className="flex flex-col gap-1">
              <p className="px-2 text-xs font-medium uppercase tracking-wide text-ink-muted">More</p>
              {secondaryNav.map((item) => (
                <NavLink key={item.href} href={item.href} label={item.label} onNavigate={close} />
              ))}
            </nav>
            <Inline>
              <CtaLink href={loginUrl} variant="outline" size="md" external className="flex-1">
                Log in
              </CtaLink>
              <CtaLink href="/contact?intent=pilot" size="md" className="flex-1">
                Request pilot
              </CtaLink>
            </Inline>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
