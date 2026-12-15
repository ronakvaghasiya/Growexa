import type { Metadata } from "next";
import { Badge, Stack } from "@growexa/ui";
import { GatedPanel } from "@/components/gated-panel";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "New campaign" };

const STEPS = [
  "Objective",
  "Audience",
  "Channels",
  "Budget (INR minor units)",
  "Dates + timezone",
  "Review (no publish until required fields)",
] as const;

export default async function BrandCampaignWizardPage() {
  await requireDashboardWorkspace("/app/brand/campaigns/new");
  const live = isFeatureEnabled("campaignsLive");

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Create campaign</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Server-validated draft resume. Publish blocked until required fields + permissions.
        </p>
      </div>

      {!live ? (
        <GatedPanel
          title="Wizard gated"
          description="Draft steps are scaffolded; mutations stay off until campaign activation."
          badge="Not live — pending provider approval"
        />
      ) : null}

      <ol className="space-y-3">
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-center gap-3 text-sm">
            <Badge variant="warning">{i + 1}</Badge>
            <span className={live ? "text-ink" : "text-ink-muted"}>{step}</span>
          </li>
        ))}
      </ol>

      <button
        type="button"
        disabled
        className="w-fit rounded-md bg-brand px-3 py-2 text-sm text-[#F7F6F2] disabled:opacity-50"
      >
        Save draft (gated)
      </button>
    </Stack>
  );
}
