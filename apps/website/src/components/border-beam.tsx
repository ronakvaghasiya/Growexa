import type { ReactNode } from "react";
import { cn } from "@growexa/ui";

/**
 * CSS border-beam accent (Magic UI pattern, no proprietary deps).
 * Spinning conic mask; hidden under prefers-reduced-motion.
 */
export function BorderBeam({
  children,
  className,
  active = true,
}: {
  children: ReactNode;
  className?: string;
  active?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg",
        active ? "bg-brand/35 p-px" : "border border-border",
        className,
      )}
    >
      {active ? (
        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[220%] w-[220%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0_68%,rgba(14,124,116,0.85)_78%,rgba(201,133,18,0.7)_86%,transparent_94%)] opacity-90 motion-safe:animate-[spin_7s_linear_infinite] motion-reduce:hidden"
        />
      ) : null}
      <div className="relative h-full rounded-[calc(0.5rem-1px)] bg-bg-elevated">{children}</div>
    </div>
  );
}
