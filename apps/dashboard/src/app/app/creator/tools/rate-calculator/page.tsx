import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { RateCalculatorForm } from "@/components/creator-tools/rate-calculator-form";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Rate calculator" };

export default async function RateCalculatorPage() {
  await requireDashboardWorkspace("/app/creator/tools/rate-calculator");
  const live = isFeatureEnabled("creatorToolsLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Collaboration rate calculator</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Transparent heuristic estimates from self-reported inputs — not verified reach and not a
          marketplace quote.
        </p>
      </div>
      {!live ? (
        <EmptyState
          title="Creator tools unavailable"
          description="creatorToolsLive is off in this environment."
          action={<Badge variant="warning">Unavailable</Badge>}
        />
      ) : (
        <RateCalculatorForm />
      )}
    </Stack>
  );
}
