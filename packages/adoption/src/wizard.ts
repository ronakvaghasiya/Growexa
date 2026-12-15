import type { WizardStepId } from "./progress";

export type WizardStepDef = {
  id: WizardStepId;
  title: string;
  description: string;
  optional?: boolean;
};

export const WIZARD_STEPS: WizardStepDef[] = [
  {
    id: "welcome",
    title: "Welcome",
    description: "Confirm how you’ll use Growexa for this workspace.",
  },
  {
    id: "goals",
    title: "Goals",
    description: "Pick a primary goal — CRM, agency delivery, creator studio, or brand discovery.",
  },
  {
    id: "workspace",
    title: "Workspace",
    description: "Choose role and organization name. Platform admin cannot self-register.",
  },
  {
    id: "connections",
    title: "Connections",
    description: "Optional — review provider checklist. Meta and Razorpay stay fail-closed until approved.",
    optional: true,
  },
  {
    id: "template",
    title: "First action",
    description: "Recommended templates for your role. Gated integrations are labeled honestly.",
    optional: true,
  },
  {
    id: "tour_offer",
    title: "Quick tour",
    description: "Optional spotlight tour of permitted dashboard chrome. You can skip and resume later.",
    optional: true,
  },
];

export function wizardIndex(step: WizardStepId): number {
  return Math.max(
    0,
    WIZARD_STEPS.findIndex((s) => s.id === step),
  );
}

export function wizardStepAt(index: number): WizardStepId {
  const clamped = Math.max(0, Math.min(WIZARD_STEPS.length - 1, index));
  return WIZARD_STEPS[clamped]!.id;
}

export function nextWizardStep(current: WizardStepId): WizardStepId | null {
  const i = wizardIndex(current);
  if (i >= WIZARD_STEPS.length - 1) return null;
  return WIZARD_STEPS[i + 1]!.id;
}

export function prevWizardStep(current: WizardStepId): WizardStepId | null {
  const i = wizardIndex(current);
  if (i <= 0) return null;
  return WIZARD_STEPS[i - 1]!.id;
}
