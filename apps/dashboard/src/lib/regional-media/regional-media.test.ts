import assert from "node:assert/strict";
import test from "node:test";
import { computeBudgetQuote, isQuoteExpired } from "./budget";
import {
  canOwnerAccept,
  isDuplicateBooking,
  paymentAllowedAfterAccept,
  validateBookingDraft,
} from "./booking";
import { isRegionalMediaCategory, parseCategory } from "./categories";
import { filterDirectoryPages, parseDirectoryFilters } from "./filters";
import { evaluateRegionalMediaGates } from "./gates";
import { previewImportBatch } from "./import";
import { validateProofDraft } from "./proof";
import {
  isDirectoryEligible,
  isDuplicateHandle,
  toPublicMediaPage,
  validateRegistrationDraft,
} from "./registration";
import { filterReportsForTenant, reportSourceLabel, validateReportDraft } from "./reports";
import { GUJARAT_REGIONS, isCanonicalRegionId, validateRegionIds } from "./regions";
import { buildSelectionDraft } from "./selection";
import { canPublishService, validateServiceDraft } from "./services";
import {
  ownershipVerifiedBadge,
  prepareVerificationDecision,
  validateVerificationDraft,
} from "./verification";
import type { OwnerMediaPage, PublicMediaPage } from "./types";

const ownerPage: OwnerMediaPage = {
  id: "11111111-1111-4111-8111-111111111111",
  organizationId: "22222222-2222-4222-8222-222222222222",
  ownerUserId: "33333333-3333-4333-8333-333333333333",
  displayName: "Ahmedabad News Desk",
  headline: "Local news",
  bio: "Self-reported bio",
  platform: "instagram",
  handle: "amd_news",
  pageUrl: "https://example.com/amd",
  category: "news",
  regionIds: ["in-gj-ahmedabad"],
  visibility: "directory",
  status: "published",
  directoryOptIn: true,
  ownershipVerified: true,
  privateEmail: "secret@example.com",
  privatePhone: "+910000000000",
  rejectionReason: null,
};

test("regional media gates fail closed by default", () => {
  const gates = evaluateRegionalMediaGates({ regionalMediaLive: false, env: {} });
  assert.equal(gates.regionalMediaLiveFlag, false);
  assert.equal(gates.directoryLiveAllowed, false);
  assert.equal(gates.directoryReadAllowed, false);
  assert.equal(gates.bookingsAllowed, false);
  assert.equal(gates.importAllowed, false);
  assert.equal(gates.paymentsAllowed, false);
  assert.ok(gates.reasons.length > 0);
});

test("regional media reads unlock directory without regionalMediaLive", () => {
  const gates = evaluateRegionalMediaGates({
    regionalMediaLive: false,
    regionalMediaReads: true,
    env: {},
  });
  assert.equal(gates.regionalMediaLiveFlag, false);
  assert.equal(gates.directoryLiveAllowed, false);
  assert.equal(gates.directoryReadAllowed, true);
  assert.equal(gates.registrationAllowed, false);
});

test("Gujarat taxonomy: canonical IDs only; rejects invented regions", () => {
  assert.ok(GUJARAT_REGIONS.length >= 20);
  assert.equal(isCanonicalRegionId("in-gj-ahmedabad"), true);
  assert.equal(isCanonicalRegionId("in-mh-mumbai"), false);
  assert.equal(validateRegionIds(["in-gj-surat", "in-gj-surat"]).ok, true);
  assert.equal(validateRegionIds(["not-a-region"]).ok, false);
});

test("categories news/city/meme/event/entertainment/other", () => {
  assert.equal(isRegionalMediaCategory("news"), true);
  assert.equal(isRegionalMediaCategory("invented"), false);
  assert.equal(parseCategory("meme").ok, true);
  assert.equal(parseCategory("bogus").ok, false);
});

test("registration: validate URLs/handles; duplicates; unpublished until review", () => {
  const badUrl = validateRegistrationDraft({
    displayName: "Page",
    platform: "instagram",
    handle: "ok_handle",
    pageUrl: "http://insecure.example",
  });
  assert.equal(badUrl.ok, false);

  const badPublish = validateRegistrationDraft({
    displayName: "Page",
    platform: "instagram",
    handle: "ok_handle",
    status: "published",
  });
  assert.equal(badPublish.ok, false);

  const ok = validateRegistrationDraft({
    displayName: "Page",
    platform: "Instagram",
    handle: "@Ok_Handle",
    pageUrl: "https://example.com/x",
    category: "city",
    regionIds: ["in-gj-ahmedabad"],
    status: "pending_review",
  });
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.value.handle, "ok_handle");
  assert.equal(ok.value.platform, "instagram");
  assert.equal(ok.value.status, "pending_review");
  assert.equal(ok.value.directoryOptIn, false);

  assert.equal(
    isDuplicateHandle(
      [{ platform: "instagram", handle: "ok_handle" }],
      { platform: "instagram", handle: "Ok_Handle" },
    ),
    true,
  );

  const pub = toPublicMediaPage(ownerPage);
  assert.equal(Object.hasOwn(pub, "privateEmail"), false);
  assert.equal(Object.hasOwn(pub, "privatePhone"), false);
  assert.equal(isDirectoryEligible(pub), true);
});

test("verification: private evidence; badge only when approved; audited reject", () => {
  const bad = validateVerificationDraft({
    pageId: ownerPage.id,
    evidenceStoragePath: "https://public.example/leak",
  });
  assert.equal(bad.ok, false);

  const ok = validateVerificationDraft({
    pageId: ownerPage.id,
    evidenceStoragePath: `org/${ownerPage.organizationId}/regional-media-verification/evidence-1.pdf`,
  });
  assert.equal(ok.ok, true);

  assert.equal(ownershipVerifiedBadge("approved"), "verified");
  assert.equal(ownershipVerifiedBadge("submitted"), "none");

  const rejectNoReason = prepareVerificationDecision({
    from: "in_review",
    to: "rejected",
  });
  assert.equal(rejectNoReason.ok, false);

  const reject = prepareVerificationDecision({
    from: "in_review",
    to: "rejected",
    rejectionReason: "Handle ownership not demonstrated",
  });
  assert.equal(reject.ok, true);

  const revoke = prepareVerificationDecision({
    from: "approved",
    to: "revoked",
    rejectionReason: "Fraudulent evidence",
  });
  assert.equal(revoke.ok, true);
});

test("directory filters: combined region+category; pagination; empty store", () => {
  const parsed = parseDirectoryFilters({
    category: "news",
    regionId: "in-gj-ahmedabad",
    page: 1,
    pageSize: 10,
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const pages: PublicMediaPage[] = [
    toPublicMediaPage(ownerPage),
    {
      ...toPublicMediaPage(ownerPage),
      id: "44444444-4444-4444-8444-444444444444",
      category: "meme",
      regionIds: ["in-gj-surat"],
      handle: "other",
    },
  ];

  const filtered = filterDirectoryPages({ pages, filters: parsed.filters });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0]?.handle, "amd_news");

  const badRegion = parseDirectoryFilters({ regionId: "in-mh-mumbai" });
  assert.equal(badRegion.ok, false);

  const empty = filterDirectoryPages({ pages: [], filters: parsed.filters });
  assert.equal(empty.total, 0);
});

test("services: INR minor units; versioned offers; ownership publish check", () => {
  assert.equal(validateServiceDraft({ title: "Post", priceMinor: 0 }).ok, false);
  assert.equal(validateServiceDraft({ title: "Post", priceMinor: 1000, currency: "USD" }).ok, false);

  const ok = validateServiceDraft({
    title: "Story pack",
    priceMinor: 50000,
    supersedesId: "55555555-5555-4555-8555-555555555555",
    currentVersion: 2,
  });
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.value.version, 3);
  assert.equal(ok.value.currency, "INR");

  assert.equal(
    canPublishService({
      pageOwnershipVerified: false,
      pageStatus: "published",
      actorOrgId: ownerPage.organizationId,
      listingOrgId: ownerPage.organizationId,
    }),
    false,
  );
  assert.equal(
    canPublishService({
      pageOwnershipVerified: true,
      pageStatus: "published",
      actorOrgId: ownerPage.organizationId,
      listingOrgId: ownerPage.organizationId,
    }),
    true,
  );
});

test("bulk selection: no duplicates; unavailable flagged", () => {
  const draft = buildSelectionDraft({
    items: [
      { pageId: ownerPage.id, unitPriceMinor: 10000 },
      { pageId: "66666666-6666-4666-8666-666666666666", unitPriceMinor: 20000 },
    ],
    availableDirectoryIds: new Set([ownerPage.id]),
  });
  assert.equal(draft.ok, true);
  if (!draft.ok) return;
  assert.equal(draft.value.items[0]?.unavailable, false);
  assert.equal(draft.value.items[1]?.unavailable, true);

  const dup = buildSelectionDraft({
    items: [
      { pageId: ownerPage.id, unitPriceMinor: 10000 },
      { pageId: ownerPage.id, unitPriceMinor: 10000 },
    ],
    availableDirectoryIds: new Set([ownerPage.id]),
  });
  assert.equal(dup.ok, false);
});

test("budget: server recomputes minor units; GST gate honest; quote expiry", () => {
  const quote = computeBudgetQuote({
    lines: [
      { pageId: ownerPage.id, unitPriceMinor: 10000 },
      { pageId: "66666666-6666-4666-8666-666666666666", unitPriceMinor: 5000, unavailable: true },
    ],
    platformFeeBps: 1000,
    now: new Date("2026-06-01T00:00:00.000Z"),
    quoteTtlMs: 3600_000,
  });
  assert.equal(quote.ok, true);
  if (!quote.ok) return;
  assert.equal(quote.quote.subtotalMinor, 10000);
  assert.equal(quote.quote.platformFeeMinor, 1000);
  assert.equal(quote.quote.gstMinor, 0);
  assert.equal(quote.quote.gstApplicable, false);
  assert.ok(quote.quote.gstNote.includes("GST"));
  assert.equal(quote.quote.totalMinor, 11000);
  assert.equal(isQuoteExpired(quote.quote.expiresAt, new Date("2026-06-01T02:00:00.000Z")), true);
  assert.equal(isQuoteExpired(quote.quote.expiresAt, new Date("2026-06-01T00:30:00.000Z")), false);
});

test("booking: idempotent; price snapshot; no payment before provider", () => {
  const draft = validateBookingDraft({
    quoteId: "77777777-7777-4777-8777-777777777777",
    pageId: ownerPage.id,
    ownerOrganizationId: ownerPage.organizationId,
    organizationId: "88888888-8888-4888-8888-888888888888",
    idempotencyKey: "idem-key-001",
    priceMinor: 10000,
    quoteExpiresAt: "2099-01-01T00:00:00.000Z",
    quoteTotalMinor: 11000,
  });
  assert.equal(draft.ok, true);
  if (!draft.ok) return;
  assert.equal(draft.value.paymentAllowed, false);
  assert.equal(draft.value.status, "pending_owner");

  assert.equal(
    isDuplicateBooking(
      [{ organizationId: draft.value.organizationId, idempotencyKey: draft.value.idempotencyKey }],
      draft.value,
    ),
    true,
  );

  assert.equal(
    canOwnerAccept({
      actorOrgId: ownerPage.organizationId,
      ownerOrganizationId: ownerPage.organizationId,
      status: "pending_owner",
    }),
    true,
  );
  assert.equal(
    paymentAllowedAfterAccept({ paymentsProviderLive: false, status: "accepted" }),
    false,
  );
});

test("publication proof: https links; private evidence path", () => {
  assert.equal(
    validateProofDraft({
      bookingId: "99999999-9999-4999-8999-999999999999",
      pageId: ownerPage.id,
      publicationUrl: "http://insecure.example",
    }).ok,
    false,
  );
  const ok = validateProofDraft({
    bookingId: "99999999-9999-4999-8999-999999999999",
    pageId: ownerPage.id,
    publicationUrl: "https://instagram.com/p/abc",
    evidenceStoragePath: `org/${ownerPage.organizationId}/regional-media-proof/shot-1.png`,
  });
  assert.equal(ok.ok, true);
});

test("reports: verified vs self-reported; null ≠ zero; tenant-scoped", () => {
  const missing = validateReportDraft({ metricKey: "reach" });
  assert.equal(missing.ok, true);
  if (!missing.ok) return;
  assert.equal(missing.value.metricValue, null);
  assert.equal(reportSourceLabel(missing.value.source), "self_reported");

  const zero = validateReportDraft({
    metricKey: "reach",
    metricValue: 0,
    source: "verified_provider",
  });
  assert.equal(zero.ok, true);
  if (!zero.ok) return;
  assert.equal(zero.value.metricValue, 0);
  assert.equal(reportSourceLabel(zero.value.source), "verified");

  const scoped = filterReportsForTenant({
    organizationId: ownerPage.organizationId,
    rows: [
      {
        id: "1",
        organizationId: ownerPage.organizationId,
        metricKey: "reach",
        metricValue: 10,
        source: "self_reported",
        notes: null,
      },
      {
        id: "2",
        organizationId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        metricKey: "reach",
        metricValue: 999,
        source: "admin",
        notes: null,
      },
    ],
  });
  assert.equal(scoped.length, 1);
});

test("import: requires source/date/permission; dedupe; preview errors; no invented rows", () => {
  const missingPerm = previewImportBatch({
    draft: {
      sourceName: "Gujarat Media Assoc",
      sourceDate: "2026-01-15",
      permissionNote: "",
      rows: [{ platform: "instagram", handle: "x" }],
    },
    existingHandles: [],
  });
  assert.equal(missingPerm.ok, false);

  const preview = previewImportBatch({
    draft: {
      sourceName: "Gujarat Media Assoc",
      sourceDate: "2026-01-15",
      permissionNote: "Written authorization on file 2026-01-10",
      rows: [
        { platform: "instagram", handle: "amd_news", regionId: "in-gj-ahmedabad", category: "news" },
        { platform: "instagram", handle: "new_page", regionId: "in-mh-mumbai" },
        { platform: "instagram", handle: "ok_page", pageUrl: "https://example.com/ok" },
      ],
    },
    existingHandles: [{ platform: "instagram", handle: "amd_news" }],
  });
  assert.equal(preview.ok, true);
  if (!preview.ok) return;
  assert.equal(preview.duplicateCount, 1);
  assert.ok(preview.errorCount >= 1);
  assert.equal(preview.rows.length, 3);
});
