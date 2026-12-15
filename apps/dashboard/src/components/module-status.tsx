import { Badge } from "@growexa/ui";

export type ModuleStatusItem = {
  id: string;
  label: string;
  available: boolean;
  detail?: string;
  /** Override Ready/Unavailable — use for honest Not live labels */
  statusLabel?: string;
};

/** Compact availability strip — honest labels only, no fabricated readiness. */
export function ModuleStatusStrip({ items }: { items: ModuleStatusItem[] }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Module availability">
      {items.map((item) => {
        const label =
          item.statusLabel ?? (item.available ? "Ready" : "Not live — pending provider approval");
        return (
          <li key={item.id}>
            <Badge variant={item.available ? "success" : "warning"} title={item.detail}>
              {item.label}: {label}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}
