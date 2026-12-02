import Link from "next/link";
import { BrandMark, cn } from "@growexa/ui";
import { SITE_NAME } from "../lib/site";

export { BrandMark };

export function BrandLogo({
  href = "/",
  className,
  compact,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-md focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus",
        className,
      )}
      aria-label={SITE_NAME}
    >
      <BrandMark className={compact ? "h-7 w-7" : "h-8 w-8"} />
      <span className="font-display text-xl font-semibold tracking-tight text-ink">{SITE_NAME}</span>
    </Link>
  );
}
