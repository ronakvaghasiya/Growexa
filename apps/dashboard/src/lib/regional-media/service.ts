import { isFeatureEnabled } from "../feature-flags";
import {
  assertBookingsAllowed,
  assertImportAllowed,
  assertRegionalMediaLive,
  evaluateRegionalMediaGates,
  type RegionalMediaGateStatus,
} from "./gates";
import { computeBudgetQuote, isQuoteExpired } from "./budget";
import {
  canOwnerAccept,
  isDuplicateBooking,
  paymentAllowedAfterAccept,
  validateBookingDraft,
} from "./booking";
import { filterDirectoryPages, parseDirectoryFilters } from "./filters";
import { previewImportBatch } from "./import";
import { validateProofDraft } from "./proof";
import {
  canEditMediaPage,
  isDuplicateHandle,
  toPublicMediaPage,
  validateRegistrationDraft,
} from "./registration";
import { filterReportsForTenant, reportSourceLabel, validateReportDraft } from "./reports";
import { buildSelectionDraft } from "./selection";
import { canPublishService, validateServiceDraft } from "./services";
import {
  ownershipVerifiedBadge,
  prepareVerificationDecision,
  validateVerificationDraft,
} from "./verification";
import type {
  CampaignReportRow,
  DirectoryFilters,
  DirectoryPage,
  OwnerMediaPage,
  PublicMediaPage,
} from "./types";

export function getRegionalMediaGates(): RegionalMediaGateStatus {
  return evaluateRegionalMediaGates({
    regionalMediaLive: isFeatureEnabled("regionalMediaLive"),
    regionalMediaReads: isFeatureEnabled("regionalMediaReadsLive"),
    localCatalogWrites: isFeatureEnabled("localCatalogWrites"),
  });
}

/**
 * Directory — reads when regionalMediaReadsLive; mutations stay on regionalMediaLive.
 * Empty store returns honest empty (no fabricated pages).
 */
export function discoverMediaPages(input: {
  filters: DirectoryFilters;
  pages?: PublicMediaPage[];
}): DirectoryPage | { error: string } {
  const gates = getRegionalMediaGates();
  const parsed = parseDirectoryFilters(input.filters);
  if (!parsed.ok) return { error: parsed.error };

  if (!gates.directoryReadAllowed) {
    return emptyDirectory(parsed.filters.page, parsed.filters.pageSize, "gated");
  }

  const store = input.pages ?? [];
  const { items, total } = filterDirectoryPages({
    pages: store,
    filters: parsed.filters,
  });

  return {
    items,
    page: parsed.filters.page,
    pageSize: parsed.filters.pageSize,
    total,
    emptyReason: total === 0 ? "none" : null,
  };
}

function emptyDirectory(
  page: number,
  pageSize: number,
  emptyReason: "gated" | "none",
): DirectoryPage {
  return { items: [], page, pageSize, total: 0, emptyReason };
}

export function prepareRegistration(input: {
  actorUserId: string;
  ownerUserId: string;
  orgRole: "owner" | "admin" | "member";
  draft: Parameters<typeof validateRegistrationDraft>[0];
  existingHandles: Array<{ platform: string; handle: string }>;
}) {
  const gates = getRegionalMediaGates();
  try {
    assertRegionalMediaLive(gates);
  } catch {
    return { ok: false as const, error: "regional_media_gated" };
  }
  if (
    !canEditMediaPage({
      actorUserId: input.actorUserId,
      ownerUserId: input.ownerUserId,
      orgRole: input.orgRole,
    })
  ) {
    return { ok: false as const, error: "forbidden" };
  }
  const validated = validateRegistrationDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  if (
    isDuplicateHandle(input.existingHandles, {
      platform: validated.value.platform,
      handle: validated.value.handle,
    })
  ) {
    return { ok: false as const, error: "duplicate_handle" };
  }
  return { ok: true as const, value: validated.value };
}

export function prepareVerification(input: {
  draft: Parameters<typeof validateVerificationDraft>[0];
}) {
  const gates = getRegionalMediaGates();
  try {
    assertRegionalMediaLive(gates);
  } catch {
    return { ok: false as const, error: "regional_media_gated" };
  }
  const validated = validateVerificationDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  return { ok: true as const, value: validated.value };
}

export function prepareServiceUpsert(input: {
  draft: Parameters<typeof validateServiceDraft>[0];
  pageOwnershipVerified: boolean;
  pageStatus: string;
  actorOrgId: string;
  listingOrgId: string;
}) {
  const gates = getRegionalMediaGates();
  try {
    assertRegionalMediaLive(gates);
  } catch {
    return { ok: false as const, error: "regional_media_gated" };
  }
  const validated = validateServiceDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  if (validated.value.status === "published") {
    if (
      !canPublishService({
        pageOwnershipVerified: input.pageOwnershipVerified,
        pageStatus: input.pageStatus,
        actorOrgId: input.actorOrgId,
        listingOrgId: input.listingOrgId,
      })
    ) {
      return { ok: false as const, error: "publish_requires_verified_page" };
    }
  }
  return { ok: true as const, value: validated.value };
}

export function prepareSelection(input: {
  items: Parameters<typeof buildSelectionDraft>[0]["items"];
  availableDirectoryIds: Set<string>;
}) {
  const gates = getRegionalMediaGates();
  try {
    assertRegionalMediaLive(gates);
  } catch {
    return { ok: false as const, error: "regional_media_gated" };
  }
  return buildSelectionDraft(input);
}

export function prepareBudgetQuote(input: {
  lines: Parameters<typeof computeBudgetQuote>[0]["lines"];
  platformFeeBps?: number;
}) {
  const gates = getRegionalMediaGates();
  try {
    assertRegionalMediaLive(gates);
  } catch {
    return { ok: false as const, error: "regional_media_gated" };
  }
  return computeBudgetQuote(input);
}

export function prepareBooking(input: {
  draft: Parameters<typeof validateBookingDraft>[0];
  existing: Array<{ organizationId: string; idempotencyKey: string }>;
}) {
  const gates = getRegionalMediaGates();
  try {
    assertBookingsAllowed(gates);
  } catch {
    return { ok: false as const, error: "regional_media_bookings_gated" };
  }
  const validated = validateBookingDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  if (
    isDuplicateBooking(input.existing, {
      organizationId: validated.value.organizationId,
      idempotencyKey: validated.value.idempotencyKey,
    })
  ) {
    return { ok: false as const, error: "duplicate_booking", value: validated.value };
  }
  return { ok: true as const, value: validated.value };
}

export function prepareOwnerAccept(input: {
  actorOrgId: string;
  ownerOrganizationId: string;
  status: Parameters<typeof canOwnerAccept>[0]["status"];
}) {
  const gates = getRegionalMediaGates();
  try {
    assertBookingsAllowed(gates);
  } catch {
    return { ok: false as const, error: "regional_media_bookings_gated" };
  }
  if (!canOwnerAccept(input)) return { ok: false as const, error: "cannot_accept" };
  return {
    ok: true as const,
    paymentAllowed: paymentAllowedAfterAccept({
      paymentsProviderLive: gates.paymentsAllowed,
      status: "accepted",
    }),
  };
}

export function prepareProof(input: {
  draft: Parameters<typeof validateProofDraft>[0];
}) {
  const gates = getRegionalMediaGates();
  try {
    assertRegionalMediaLive(gates);
  } catch {
    return { ok: false as const, error: "regional_media_gated" };
  }
  const validated = validateProofDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  return { ok: true as const, value: validated.value };
}

export function prepareReport(input: {
  organizationId: string;
  draft: Parameters<typeof validateReportDraft>[0];
  existingRows?: CampaignReportRow[];
}) {
  const gates = getRegionalMediaGates();
  try {
    assertRegionalMediaLive(gates);
  } catch {
    return { ok: false as const, error: "regional_media_gated" };
  }
  const validated = validateReportDraft(input.draft);
  if (!validated.ok) return { ok: false as const, error: validated.error };
  const scoped = filterReportsForTenant({
    rows: input.existingRows ?? [],
    organizationId: input.organizationId,
  });
  return {
    ok: true as const,
    value: validated.value,
    tenantRowCount: scoped.length,
    sourceLabel: reportSourceLabel(validated.value.source),
  };
}

export function prepareImportPreview(input: {
  draft: Parameters<typeof previewImportBatch>[0]["draft"];
  existingHandles: Array<{ platform: string; handle: string }>;
}) {
  const gates = getRegionalMediaGates();
  try {
    assertImportAllowed(gates);
  } catch {
    return { ok: false as const, error: "regional_media_import_gated" };
  }
  return previewImportBatch(input);
}

export function ownerPagePublicView(page: OwnerMediaPage): PublicMediaPage {
  return toPublicMediaPage(page);
}

export {
  ownershipVerifiedBadge,
  prepareVerificationDecision,
  isQuoteExpired,
};
