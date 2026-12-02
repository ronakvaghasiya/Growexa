import type { MarketplaceServiceListing, MarketplaceServiceStatus } from "./types";

export type ServiceDraftInput = {
  title: string;
  description?: string | null;
  deliverables?: string[];
  priceMinor: number;
  currency?: string;
  availabilityNote?: string | null;
  status?: MarketplaceServiceStatus;
};

export type ServiceValidationResult =
  | { ok: true; value: Required<Pick<ServiceDraftInput, "title" | "priceMinor" | "currency" | "status">> & {
      description: string | null;
      deliverables: string[];
      availabilityNote: string | null;
    } }
  | { ok: false; error: string };

export function validateServiceDraft(input: ServiceDraftInput): ServiceValidationResult {
  if (typeof input.title !== "string") return { ok: false, error: "invalid_title" };
  const title = input.title.trim();
  if (title.length < 1 || title.length > 160) return { ok: false, error: "invalid_title" };

  if (!Number.isInteger(input.priceMinor) || input.priceMinor <= 0) {
    return { ok: false, error: "invalid_price_minor" };
  }

  const currency = (input.currency ?? "INR").toUpperCase();
  if (currency !== "INR") return { ok: false, error: "invalid_currency" };

  let description: string | null = null;
  if (input.description !== undefined && input.description !== null && input.description !== "") {
    if (typeof input.description !== "string" || input.description.trim().length > 4000) {
      return { ok: false, error: "invalid_description" };
    }
    description = input.description.trim();
  }

  const deliverables: string[] = [];
  if (input.deliverables !== undefined) {
    if (!Array.isArray(input.deliverables) || input.deliverables.length > 20) {
      return { ok: false, error: "invalid_deliverables" };
    }
    for (const d of input.deliverables) {
      if (typeof d !== "string" || d.trim().length < 1 || d.trim().length > 200) {
        return { ok: false, error: "invalid_deliverables" };
      }
      deliverables.push(d.trim());
    }
  }

  let availabilityNote: string | null = null;
  if (
    input.availabilityNote !== undefined &&
    input.availabilityNote !== null &&
    input.availabilityNote !== ""
  ) {
    if (typeof input.availabilityNote !== "string" || input.availabilityNote.trim().length > 500) {
      return { ok: false, error: "invalid_availability" };
    }
    availabilityNote = input.availabilityNote.trim();
  }

  const status = input.status ?? "draft";
  if (!["draft", "published", "archived"].includes(status)) {
    return { ok: false, error: "invalid_status" };
  }

  return {
    ok: true,
    value: {
      title,
      description,
      deliverables,
      priceMinor: input.priceMinor,
      currency: "INR",
      availabilityNote,
      status,
    },
  };
}

export function canMutateService(input: {
  actorOrgId: string;
  listing: Pick<MarketplaceServiceListing, "organizationId">;
}): boolean {
  return input.actorOrgId === input.listing.organizationId;
}
