import { cn } from "@growexa/ui";
import {
  availabilityLabel,
  type FeatureAvailability,
} from "../content/features";

const styles: Record<FeatureAvailability, string> = {
  available: "bg-success/15 text-success",
  pilot: "bg-brand/15 text-brand",
  planned: "bg-bg-muted text-ink-muted",
};

export function StatusBadge({
  availability,
  className,
}: {
  availability: FeatureAvailability;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        styles[availability],
        className,
      )}
    >
      {availabilityLabel[availability]}
    </span>
  );
}
