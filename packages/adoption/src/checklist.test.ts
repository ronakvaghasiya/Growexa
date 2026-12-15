import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildChecklist,
  checklistSummary,
  resolveChecklistOrgType,
  type ChecklistFacts,
} from "./checklist.ts";

function baseFacts(over: Partial<ChecklistFacts> = {}): ChecklistFacts {
  return {
    hasDisplayName: false,
    welcomeSeen: false,
    tourStartedOrDone: false,
    leadCount: 0,
    clientLinkCount: 0,
    followUpCount: 0,
    hasVisitedAutomation: false,
    hasVisitedStudio: false,
    hasVisitedBrandHome: false,
    hasVisitedMediaHome: false,
    hasVisitedIntegrations: false,
    hasOpenedHelp: false,
    hasSubmittedFeedback: false,
    hasVisitedAdminUsers: false,
    hasVisitedAdminOrgs: false,
    hasVisitedProviderChecklist: false,
    flags: {
      leadCrmLive: true,
      agencyClientsLive: true,
      aiStudioLive: true,
      marketplaceLive: false,
      regionalMediaLive: false,
    },
    ...over,
  };
}

test("agency checklist never marks lead complete without rows", () => {
  const items = buildChecklist({ orgType: "agency", facts: baseFacts({ leadCount: 0 }) });
  const lead = items.find((i) => i.id === "create_first_lead");
  assert.ok(lead);
  assert.equal(lead!.complete, false);
});

test("agency checklist completes lead when count > 0", () => {
  const items = buildChecklist({
    orgType: "agency",
    facts: baseFacts({ leadCount: 2, hasDisplayName: true, welcomeSeen: true }),
  });
  assert.equal(items.find((i) => i.id === "create_first_lead")?.complete, true);
  assert.equal(items.find((i) => i.id === "complete_profile")?.complete, true);
});

test("unavailable evidence stays incomplete", () => {
  const items = buildChecklist({
    orgType: "business",
    facts: baseFacts({ leadCount: null }),
  });
  const lead = items.find((i) => i.id === "create_first_lead");
  assert.equal(lead?.complete, false);
  assert.equal(lead?.evidenceUnavailable, true);
});

test("gated regional media item hidden when flag off", () => {
  const items = buildChecklist({
    orgType: "media_partner",
    facts: baseFacts({ flags: { ...baseFacts().flags, regionalMediaLive: false } }),
  });
  assert.equal(
    items.some((i) => i.id === "visit_media_home"),
    false,
  );
});

test("summary percent from real completions only", () => {
  const items = buildChecklist({
    orgType: "creator",
    facts: baseFacts({
      hasDisplayName: true,
      welcomeSeen: true,
      hasVisitedStudio: true,
      flags: { ...baseFacts().flags, marketplaceLive: false },
    }),
  });
  const summary = checklistSummary(items);
  assert.ok(summary.total > 0);
  assert.ok(summary.complete >= 2);
  assert.equal(summary.percent, Math.round((summary.complete / summary.total) * 100));
});

test("resolveChecklistOrgType maps admin and media", () => {
  assert.equal(resolveChecklistOrgType({ orgType: null, isPlatformAdmin: true }), "platform_admin");
  assert.equal(
    resolveChecklistOrgType({ orgType: "agency", preferMediaPartner: true }),
    "media_partner",
  );
  assert.equal(resolveChecklistOrgType({ orgType: "brand" }), "brand");
});
