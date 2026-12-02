"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Button, Container, Inline, cn } from "@growexa/ui";
import {
  audienceNav,
  loginUrl,
  primaryNav,
  productNav,
  secondaryNav,
  type NavGroup,
  type NavItem,
} from "../lib/site";
import { BrandLogo } from "./brand-logo";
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

function NavDropdown({ group, wide }: { group: NavGroup; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const active = group.items.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className={cn(
          "rounded-md px-2 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
          active || open ? "bg-bg-muted text-ink" : "text-ink-muted hover:text-ink",
        )}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        {group.label}
      </button>
      {open ? (
        <div
          id={panelId}
          role="menu"
          className={cn(
            "absolute left-0 top-full z-50 pt-2 motion-safe:animate-[fade-up_160ms_ease-out]",
            wide ? "w-[28rem]" : "w-80",
          )}
        >
          <div className="overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-[0_18px_40px_-28px_rgba(11,20,32,0.55)]">
            <div className="border-b border-border bg-bg-muted/50 px-3 py-2">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                {group.label}
              </p>
            </div>
            <div className={cn("p-2", wide ? "grid grid-cols-2 gap-1" : "flex flex-col gap-0.5")}>
              {group.items.map((item) => (
                <DropdownItem key={item.href} item={item} onNavigate={() => setOpen(false)} />
              ))}
            </div>
            {group.id === "product" ? (
              <div className="border-t border-border bg-bg-muted/40 px-3 py-2.5">
                <Link
                  href="/contact?intent=demo"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-brand hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Book a product demo →
                </Link>
              </div>
            ) : null}
            {group.id === "solutions" ? (
              <div className="border-t border-border bg-bg-muted/40 px-3 py-2.5">
                <Link
                  href="/pricing"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-brand hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Compare plan shapes →
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DropdownItem({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      role="menuitem"
      onClick={onNavigate}
      className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-bg-muted focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <span className="block text-sm font-medium text-ink">{item.label}</span>
      {item.description ? (
        <span className="mt-0.5 block text-xs leading-snug text-ink-muted">{item.description}</span>
      ) : null}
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
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/85 shadow-[0_1px_0_rgba(11,20,32,0.04)] backdrop-blur-md supports-[backdrop-filter]:bg-bg/75">
      <Container className="flex h-14 items-center justify-between gap-4 sm:h-16">
        <BrandLogo compact />

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          <NavDropdown group={productNav} />
          <NavDropdown group={audienceNav} wide />
          {primaryNav.map((item) => (
            <NavLink key={item.href} href={item.href} label={item.label} />
          ))}
        </nav>

        <Inline className="hidden lg:flex">
          <CtaLink href={loginUrl} variant="ghost" size="md" external>
            Log in
          </CtaLink>
          <CtaLink href="/contact?intent=demo" size="md">
            Book a demo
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
            <nav aria-label="Mobile product" className="flex flex-col gap-1">
              <p className="px-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
                Product
              </p>
              {productNav.items.map((item) => (
                <NavLink key={item.href} href={item.href} label={item.label} onNavigate={close} />
              ))}
            </nav>
            <nav aria-label="Mobile solutions" className="flex flex-col gap-1">
              <p className="px-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
                Solutions
              </p>
              {audienceNav.items.map((item) => (
                <NavLink key={item.href} href={item.href} label={item.label} onNavigate={close} />
              ))}
            </nav>
            <nav aria-label="Mobile primary" className="flex flex-col gap-1">
              {primaryNav.map((item) => (
                <NavLink key={item.href} href={item.href} label={item.label} onNavigate={close} />
              ))}
            </nav>
            <nav aria-label="More" className="flex flex-col gap-1">
              <p className="px-2 text-xs font-medium uppercase tracking-wide text-ink-muted">More</p>
              {secondaryNav
                .filter(
                  (item) =>
                    !productNav.items.some((p) => p.href === item.href) &&
                    !audienceNav.items.some((a) => a.href === item.href),
                )
                .map((item) => (
                  <NavLink key={item.href} href={item.href} label={item.label} onNavigate={close} />
                ))}
            </nav>
            <Inline>
              <CtaLink href={loginUrl} variant="outline" size="md" external className="flex-1">
                Log in
              </CtaLink>
              <CtaLink href="/contact?intent=demo" size="md" className="flex-1">
                Book a demo
              </CtaLink>
            </Inline>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
