import Link from "next/link";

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
      className="flex flex-wrap gap-3 border-b border-border pb-2 text-sm"
    >
      {ITEMS.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={
            current === item.id
              ? "font-medium text-ink underline-offset-4"
              : "text-ink-muted hover:text-ink"
          }
          aria-current={current === item.id ? "page" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
