import { cn } from "@growexa/ui";

const DEFAULT_ITEMS = [
  "Lead CRM",
  "Pipeline stages",
  "Follow-ups",
  "Agency workspaces",
  "Org-admin export",
  "AI Studio*",
  "Instagram automation*",
  "WhatsApp automation*",
  "Creator marketplace*",
  "Regional media*",
] as const;

/**
 * MIT Magic UI–style infinite marquee (CSS only). Asterisk items are approval-gated.
 * Static wrap when prefers-reduced-motion.
 */
export function CapabilityMarquee({
  items = DEFAULT_ITEMS,
  className,
  caption = "* Approval-gated until provider / product activation",
}: {
  items?: readonly string[];
  className?: string;
  caption?: string;
}) {
  const row = [...items, ...items];

  return (
    <div className={cn("border-y border-border bg-bg-muted/30", className)}>
      <div className="overflow-hidden py-4">
        <ul
          className="flex w-max gap-8 px-4 motion-safe:animate-[marquee_42s_linear_infinite] motion-reduce:animate-none motion-reduce:flex-wrap motion-reduce:w-full motion-reduce:justify-center"
          aria-label="Product capabilities"
        >
          {row.map((item, index) => (
            <li
              key={`${item}-${index}`}
              className="shrink-0 text-sm font-medium tracking-wide text-ink-muted"
              aria-hidden={index >= items.length ? true : undefined}
            >
              <span className="text-brand">◇</span> {item}
            </li>
          ))}
        </ul>
      </div>
      {caption ? (
        <p className="border-t border-border/70 px-4 py-2 text-center text-xs text-ink-muted">
          {caption}
        </p>
      ) : null}
    </div>
  );
}
