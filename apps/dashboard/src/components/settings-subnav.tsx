import Link from "next/link";
import { cn } from "@growexa/ui";

const ITEMS = [
  { id: "profile" as const, href: "/app/settings/profile", label: "Profile" },
  { id: "subscription" as const, href: "/app/settings/subscription", label: "Subscription" },
  { id: "billing" as const, href: "/app/settings/billing", label: "Payment history" },
  {
    id: "connected-accounts" as const,
    href: "/app/settings/connected-accounts",
    label: "Connected accounts",
  },
  {
    id: "integrations" as const,
    href: "/app/settings/integrations",
    label: "Integrations",
  },
];

export function SettingsSubnav({
  current,
}: {
  current: "profile" | "subscription" | "billing" | "connected-accounts" | "integrations";
}) {
  return (
    <nav
      aria-label="Settings"
      className="flex flex-wrap gap-1 border-b border-border pb-0 text-sm"
    >
      {ITEMS.map((item) => {
        const active = current === item.id;
        return (
          <Link
            key={item.id}
            href={item.href}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 transition-colors",
              "focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
              active
                ? "border-brand font-medium text-ink"
                : "border-transparent text-ink-muted hover:text-ink",
            )}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
