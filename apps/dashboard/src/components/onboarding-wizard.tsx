"use client";

import * as React from "react";
import {
  WIZARD_STEPS,
  nextWizardStep,
  prevWizardStep,
  templatesForOrg,
  type WizardStepId,
} from "@growexa/adoption";
import { SELF_SERVE_ROLES, type SelfServeRole } from "@growexa/auth";
import {
  BrandMark,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Stack,
} from "@growexa/ui";

const ROLE_LABELS: Record<SelfServeRole, string> = {
  agency: "Agency — manage clients, CRM, and delivery",
  business: "Business — lead CRM and automation",
  brand: "Brand — campaigns and creator discovery",
  creator: "Creator — AI Studio and marketplace profile",
};

const GOAL_OPTIONS: { id: string; label: string; roleHint: SelfServeRole }[] = [
  { id: "crm", label: "Capture and nurture leads", roleHint: "business" },
  { id: "agency", label: "Deliver for multiple clients", roleHint: "agency" },
  { id: "creator", label: "Create content with AI Studio", roleHint: "creator" },
  { id: "brand", label: "Discover creators and run campaigns", roleHint: "brand" },
];

function onboardingErrorMessage(code: string): string {
  switch (code) {
    case "invalid_role":
      return "Choose a valid workspace role. Platform admin cannot self-register.";
    case "org_required":
      return "Organization name is required.";
    case "onboarding_failed":
      return "Unable to complete onboarding. Try again or contact support.";
    case "supabase_unconfigured":
      return "Sign-in service is not configured yet.";
    default:
      return "Unable to continue. Check your details and try again.";
  }
}

export function OnboardingWizard({
  errorParam,
  completeAction,
}: {
  errorParam: string | null;
  completeAction: (formData: FormData) => Promise<void>;
}) {
  const [step, setStep] = React.useState<WizardStepId>("welcome");
  const [role, setRole] = React.useState<SelfServeRole>("agency");
  const [goal, setGoal] = React.useState(GOAL_OPTIONS[0]!.id);
  const [orgName, setOrgName] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const stepDef = WIZARD_STEPS.find((s) => s.id === step)!;
  const stepIndex = WIZARD_STEPS.findIndex((s) => s.id === step);
  const templates = templatesForOrg(role);

  function goNext() {
    if (step === "workspace" && (!orgName.trim() || !role)) return;
    const n = nextWizardStep(step);
    if (n) setStep(n);
  }

  function goBack() {
    const p = prevWizardStep(step);
    if (p) setStep(p);
  }

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <div className="mb-3 flex items-center gap-2.5">
          <BrandMark className="h-8 w-8" />
          <span className="font-display text-lg font-semibold tracking-tight text-ink">Growexa</span>
        </div>
        <CardTitle>{stepDef.title}</CardTitle>
        <CardDescription>{stepDef.description}</CardDescription>
        <p className="pt-2 text-xs text-ink-muted" aria-live="polite">
          Step {stepIndex + 1} of {WIZARD_STEPS.length}
          {stepDef.optional ? " · optional" : ""}
        </p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-border"
          role="progressbar"
          aria-valuenow={stepIndex + 1}
          aria-valuemin={1}
          aria-valuemax={WIZARD_STEPS.length}
        >
          <div
            className="h-full bg-brand transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${((stepIndex + 1) / WIZARD_STEPS.length) * 100}%` }}
          />
        </div>
      </CardHeader>
      <CardContent>
        <Stack className="gap-4">
          {errorParam ? (
            <p className="text-sm text-danger" role="alert">
              {onboardingErrorMessage(errorParam)}
            </p>
          ) : null}

          {step === "welcome" ? (
            <p className="text-sm leading-relaxed text-ink">
              We’ll set up your workspace in a few steps. Payment and Meta channels stay gated until
              approvals — nothing is marked live prematurely.
            </p>
          ) : null}

          {step === "goals" ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Primary goal</legend>
              {GOAL_OPTIONS.map((g) => (
                <label key={g.id} className="flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="goal"
                    value={g.id}
                    checked={goal === g.id}
                    onChange={() => {
                      setGoal(g.id);
                      setRole(g.roleHint);
                    }}
                    className="mt-1"
                  />
                  <span>{g.label}</span>
                </label>
              ))}
            </fieldset>
          ) : null}

          {step === "workspace" ? (
            <div className="space-y-3">
              <label className="text-sm font-medium" htmlFor="role">
                Workspace type
              </label>
              <select
                id="role"
                name="role"
                required
                className="flex h-10 w-full rounded-md border border-border bg-bg-elevated px-3 text-sm"
                value={role}
                onChange={(e) => setRole(e.target.value as SelfServeRole)}
              >
                {SELF_SERVE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
              <label className="text-sm font-medium" htmlFor="organization_name">
                Organization name
              </label>
              <Input
                id="organization_name"
                name="organization_name"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Your company or brand"
              />
              <label className="text-sm font-medium" htmlFor="display_name">
                Your display name
              </label>
              <Input
                id="display_name"
                name="display_name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Optional"
              />
            </div>
          ) : null}

          {step === "connections" ? (
            <div className="space-y-2 text-sm text-ink">
              <p>
                After setup, open <strong>Settings → Integrations</strong> for the provider
                checklist. Instagram, WhatsApp, and Razorpay stay fail-closed until approved.
              </p>
              <p className="text-ink-muted">Optional — skip and return anytime from the dashboard.</p>
            </div>
          ) : null}

          {step === "template" ? (
            <ul className="space-y-2 text-sm">
              {templates.slice(0, 4).map((t) => (
                <li key={t.id} className="rounded-md border border-border px-3 py-2">
                  <p className="font-medium">{t.title}</p>
                  <p className="text-ink-muted">{t.description}</p>
                  {t.gateLabel ? (
                    <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                      {t.gateLabel}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          {step === "tour_offer" ? (
            <div className="space-y-3">
              <p className="text-sm text-ink">
                After you continue, a personalized welcome and optional spotlight tour appear on
                first login. Use Next, Back, Skip, Resume, or Restart anytime from Getting Started.
              </p>
              <form action={completeAction} className="space-y-3">
                <input type="hidden" name="role" value={role} />
                <input type="hidden" name="organization_name" value={orgName} />
                <input type="hidden" name="display_name" value={displayName} />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={goBack}>
                    Back
                  </Button>
                  <Button type="submit" disabled={!orgName.trim()}>
                    Continue to workspace
                  </Button>
                </div>
              </form>
            </div>
          ) : null}

          {step !== "tour_offer" ? (
            <div className="flex flex-wrap gap-2">
              {stepIndex > 0 ? (
                <Button type="button" variant="outline" onClick={goBack}>
                  Back
                </Button>
              ) : null}
              {stepDef.optional ? (
                <Button type="button" variant="ghost" onClick={goNext}>
                  Skip
                </Button>
              ) : null}
              <Button
                type="button"
                onClick={goNext}
                disabled={step === "workspace" && !orgName.trim()}
              >
                Next
              </Button>
            </div>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}
