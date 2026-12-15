"use client";

import * as React from "react";
import type { ChecklistItemState, TourStepDef, TourStatus } from "@growexa/adoption";
import { WelcomeModal } from "./welcome-modal";
import { GettingStartedPanel } from "./getting-started";
import { VisitTracker } from "./visit-tracker";

const ORG_LABELS: Record<string, string> = {
  agency: "Agency",
  business: "Business",
  brand: "Brand",
  creator: "Creator",
};

export function AdoptionHost({
  displayName,
  workspaceName,
  orgType,
  showWelcome,
  items,
  summary,
  checklistDismissed,
  tourSteps,
  tourStatus,
  tourStepIndex,
  tourLabel,
}: {
  displayName: string | null;
  workspaceName: string;
  orgType: string;
  showWelcome: boolean;
  items: ChecklistItemState[];
  summary: { total: number; complete: number; percent: number };
  checklistDismissed: boolean;
  tourSteps: TourStepDef[];
  tourStatus: TourStatus;
  tourStepIndex: number;
  tourLabel: string;
}) {
  const [pendingTour, setPendingTour] = React.useState(false);

  return (
    <>
      <VisitTracker />
      <WelcomeModal
        displayName={displayName}
        workspaceName={workspaceName}
        orgTypeLabel={ORG_LABELS[orgType] ?? orgType}
        show={showWelcome}
        onStartTour={() => setPendingTour(true)}
      />
      <GettingStartedPanel
        items={items}
        summary={summary}
        dismissed={checklistDismissed}
        tourSteps={tourSteps}
        tourStatus={tourStatus}
        tourStepIndex={tourStepIndex}
        tourLabel={tourLabel}
        autoStartTour={pendingTour}
        onAutoStartConsumed={() => setPendingTour(false)}
      />
    </>
  );
}
