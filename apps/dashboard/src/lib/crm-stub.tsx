import { GatedPanel } from "@/components/gated-panel";

export function CrmStubPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">{title}</h1>
      <GatedPanel title={`${title} not live yet`} description={description} badge="CRM next" />
    </div>
  );
}
