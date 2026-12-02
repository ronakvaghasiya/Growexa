import type { CampaignWizardStep } from "./types";

const STEPS: CampaignWizardStep[] = [
  "objective",
  "audience",
  "channels",
  "budget",
  "dates",
  "review",
];

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type WizardDraftInput = {
  name?: string;
  objective?: string | null;
  audienceSummary?: string | null;
  channels?: string[];
  budgetTotalMinor?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  timezone?: string;
  wizardStep?: CampaignWizardStep;
};

export type WizardValidationResult =
  | {
      ok: true;
      value: {
        name: string;
        objective: string | null;
        audienceSummary: string | null;
        channels: string[];
        budgetTotalMinor: number | null;
        startsAt: string | null;
        endsAt: string | null;
        timezone: string;
        wizardStep: CampaignWizardStep;
      };
    }
  | { ok: false; error: string };

const ALLOWED_CHANNELS = new Set([
  "instagram",
  "youtube",
  "whatsapp",
  "regional_media",
  "other",
]);

export function nextWizardStep(current: CampaignWizardStep): CampaignWizardStep | null {
  const i = STEPS.indexOf(current);
  if (i < 0 || i >= STEPS.length - 1) return null;
  return STEPS[i + 1]!;
}

export function previousWizardStep(current: CampaignWizardStep): CampaignWizardStep | null {
  const i = STEPS.indexOf(current);
  if (i <= 0) return null;
  return STEPS[i - 1]!;
}

export function validateWizardDraft(input: WizardDraftInput): WizardValidationResult {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 160) return { ok: false, error: "invalid_name" };

  let objective: string | null = null;
  if (input.objective !== undefined && input.objective !== null && input.objective !== "") {
    if (typeof input.objective !== "string" || input.objective.trim().length > 2000) {
      return { ok: false, error: "invalid_objective" };
    }
    objective = input.objective.trim();
  }

  let audienceSummary: string | null = null;
  if (
    input.audienceSummary !== undefined &&
    input.audienceSummary !== null &&
    input.audienceSummary !== ""
  ) {
    if (
      typeof input.audienceSummary !== "string" ||
      input.audienceSummary.trim().length > 2000
    ) {
      return { ok: false, error: "invalid_audience" };
    }
    audienceSummary = input.audienceSummary.trim();
  }

  const channels: string[] = [];
  if (input.channels !== undefined) {
    if (!Array.isArray(input.channels)) return { ok: false, error: "invalid_channels" };
    for (const ch of input.channels) {
      if (typeof ch !== "string") return { ok: false, error: "invalid_channels" };
      const normalized = ch.trim().toLowerCase();
      if (!ALLOWED_CHANNELS.has(normalized)) return { ok: false, error: "invalid_channels" };
      if (!channels.includes(normalized)) channels.push(normalized);
    }
  }

  let budgetTotalMinor: number | null = null;
  if (input.budgetTotalMinor !== undefined && input.budgetTotalMinor !== null) {
    if (!Number.isInteger(input.budgetTotalMinor) || input.budgetTotalMinor < 0) {
      return { ok: false, error: "invalid_budget" };
    }
    budgetTotalMinor = input.budgetTotalMinor;
  }

  let startsAt: string | null = null;
  let endsAt: string | null = null;
  if (input.startsAt !== undefined && input.startsAt !== null && input.startsAt !== "") {
    if (typeof input.startsAt !== "string" || !Number.isFinite(Date.parse(input.startsAt))) {
      return { ok: false, error: "invalid_starts_at" };
    }
    startsAt = new Date(input.startsAt).toISOString();
  }
  if (input.endsAt !== undefined && input.endsAt !== null && input.endsAt !== "") {
    if (typeof input.endsAt !== "string" || !Number.isFinite(Date.parse(input.endsAt))) {
      return { ok: false, error: "invalid_ends_at" };
    }
    endsAt = new Date(input.endsAt).toISOString();
  }
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
    return { ok: false, error: "invalid_date_range" };
  }

  const timezone =
    typeof input.timezone === "string" && input.timezone.trim()
      ? input.timezone.trim().slice(0, 64)
      : "Asia/Kolkata";

  const wizardStep: CampaignWizardStep =
    input.wizardStep && STEPS.includes(input.wizardStep) ? input.wizardStep : "objective";

  return {
    ok: true,
    value: {
      name,
      objective,
      audienceSummary,
      channels,
      budgetTotalMinor,
      startsAt,
      endsAt,
      timezone,
      wizardStep,
    },
  };
}

export function isValidCampaignId(id: string): boolean {
  return UUID_RE.test(id);
}
