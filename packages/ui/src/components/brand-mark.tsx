import { cn } from "../lib/cn";

/** Shared Growexa mark — Volt Lattice (provisional pending founder brand lock). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={cn("h-8 w-8 shrink-0", className)}
      viewBox="0 0 48 48"
      role="img"
      aria-hidden
    >
      <rect width="48" height="48" rx="12" fill="#0B1420" />
      <path
        fill="#0E7C74"
        d="M12 34V14h6.4l4.9 11.1L28.2 14H34.6v20h-4.8V22.4L25.1 34h-4.2l-5.1-11.6V34H12z"
      />
      <circle cx="37" cy="13" r="3.2" fill="#C98512" />
      <path
        stroke="#1B6B9E"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        d="M37 16.5v5.5M34.2 19.5H39.8"
      />
    </svg>
  );
}
