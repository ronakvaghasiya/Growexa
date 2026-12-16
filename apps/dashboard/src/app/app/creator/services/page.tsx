import type { Metadata } from "next";
import { Badge, EmptyState, Stack } from "@growexa/ui";
import { ServiceEditor } from "@/components/marketplace/service-editor";
import { getMarketplaceGates } from "@/lib/marketplace";
import { fetchOwnerProfile, fetchOwnerServices } from "@/lib/marketplace/repo";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Creator services" };

export default async function CreatorServicesPage() {
  const workspace = await requireDashboardWorkspace("/app/creator/services");
  const gates = getMarketplaceGates();
  const profile = await fetchOwnerProfile(workspace.active.organizationId);
  const services = await fetchOwnerServices(workspace.active.organizationId);

  return (
    <Stack className="gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Service listings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Deliverables and INR pricing persisted to your workspace. No seeded rates. Commercial
          marketplace claims stay off until marketplaceLive.
        </p>
      </div>

      {!profile && gates.servicesAllowed ? (
        <EmptyState
          title="Create a profile first"
          description="Service listings require a marketplace profile in this organization."
          action={<Badge variant="warning">Profile required</Badge>}
        />
      ) : null}

      {gates.servicesAllowed && profile ? <ServiceEditor servicesAllowed /> : null}

      {!gates.servicesAllowed ? (
        <EmptyState
          title="Service writes unavailable"
          description="Enable localCatalogWrites or marketplaceLive to manage listings."
          action={<Badge variant="warning">Gated</Badge>}
        />
      ) : services.length === 0 ? (
        <EmptyState
          title="No services"
          description="Honest empty — create a draft listing when you are ready."
          action={<Badge variant="warning">Empty</Badge>}
        />
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {services.map((s) => (
            <li key={s.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-medium">{s.title}</p>
                <p className="text-ink-muted">
                  {s.status} · ₹{(s.priceMinor / 100).toLocaleString("en-IN")}
                </p>
              </div>
              {!gates.marketplaceLiveFlag ? (
                <Badge variant="warning">Local catalog</Badge>
              ) : (
                <Badge variant="success">Live</Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
