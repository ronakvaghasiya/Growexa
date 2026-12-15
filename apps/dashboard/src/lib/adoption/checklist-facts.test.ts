import assert from "node:assert/strict";
import { test } from "node:test";
import { buildChecklist, checklistSummary, type ChecklistFacts } from "@growexa/adoption";

test("dashboard agency checklist ignores null lead counts as incomplete", () => {
  const facts: ChecklistFacts = {
    hasDisplayName: true,
    welcomeSeen: true,
    tourStartedOrDone: false,
    leadCount: null,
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
  };
  const items = buildChecklist({ orgType: "agency", facts });
  const lead = items.find((i) => i.id === "create_first_lead");
  assert.equal(lead?.complete, false);
  assert.equal(lead?.evidenceUnavailable, true);
  const summary = checklistSummary(items);
  assert.ok(summary.complete < summary.total);
});
