import type { LeadStatus } from "./lead-status";

export type ScoringInput = {
  status: LeadStatus;
  hasEmail: boolean;
  hasPhone: boolean;
  hasSource: boolean;
  hasConsent: boolean;
  hasNextAction: boolean;
  notesLength: number;
  /** Optional validated AI intent signal — ignored if missing/invalid */
  aiIntent?: "high" | "medium" | "low" | "unknown" | null;
};

export type ScoreBreakdown = {
  total: number;
  parts: { key: string; points: number; reason: string }[];
};

/**
 * Deterministic priority rubric (0–100). No sensitive-attribute inference.
 * Missing fields score 0 for that part — never fabricate completeness.
 */
export function scoreLead(input: ScoringInput): ScoreBreakdown {
  const parts: ScoreBreakdown["parts"] = [];

  if (input.hasEmail) {
    parts.push({ key: "email", points: 20, reason: "Contact email present" });
  }
  if (input.hasPhone) {
    parts.push({ key: "phone", points: 10, reason: "Phone present" });
  }
  if (input.hasSource) {
    parts.push({ key: "source", points: 10, reason: "Source attributed" });
  }
  if (input.hasConsent) {
    parts.push({ key: "consent", points: 15, reason: "Consent recorded" });
  }
  if (input.hasNextAction) {
    parts.push({ key: "next_action", points: 15, reason: "Next action scheduled" });
  }
  if (input.notesLength >= 20) {
    parts.push({ key: "notes", points: 10, reason: "Notes with substance" });
  }

  const stagePoints: Record<LeadStatus, number> = {
    new: 5,
    contacted: 10,
    qualified: 20,
    won: 20,
    lost: 0,
    archived: 0,
  };
  parts.push({
    key: "stage",
    points: stagePoints[input.status],
    reason: `Stage ${input.status}`,
  });

  if (input.aiIntent === "high") {
    parts.push({ key: "ai_intent", points: 10, reason: "Validated AI intent: high" });
  } else if (input.aiIntent === "medium") {
    parts.push({ key: "ai_intent", points: 5, reason: "Validated AI intent: medium" });
  }

  const total = Math.min(
    100,
    parts.reduce((sum, part) => sum + part.points, 0),
  );

  return { total, parts };
}
