import { Badge } from "@growexa/ui";

export type ModuleStatusItem = {
  id: string;
  label: string;
  available: boolean;
  detail?: string;
};

/** Compact availability strip — honest labels only, no fabricated readiness. */
export function ModuleStatusStrip({ items }: { items: ModuleStatusItem[] }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Module availability">
      {items.map((item) => (
        <li key={item.id}>
          <Badge variant={item.available ? "success" : "warning"} title={item.detail}>
            {item.label}: {item.available ? "Ready" : "Unavailable"}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
