/**
 * Collaboration rate calculator — transparent heuristic estimates.
 * Never claims verified reach; self-reported inputs stay labeled.
 */

export type RateCalcInput = {
  platform: "instagram" | "youtube" | "whatsapp" | "other";
  contentType: "reel" | "post" | "story" | "video" | "short" | "other";
  /** Self-reported followers — null means unknown (not zero). */
  followersSelfReported: number | null;
  /** Basis points (150 = 1.5%). Null = unknown. */
  engagementRateBps: number | null;
};

export type RateCalcResult =
  | {
      ok: true;
      suggestedRateMinor: number;
      currency: "INR";
      bandLowMinor: number;
      bandHighMinor: number;
      method: string;
      disclaimer: string;
    }
  | { ok: false; error: string };

const PLATFORM_BASE: Record<RateCalcInput["platform"], number> = {
  instagram: 800_00,
  youtube: 1500_00,
  whatsapp: 400_00,
  other: 500_00,
};

const CONTENT_MULT: Record<RateCalcInput["contentType"], number> = {
  reel: 1.4,
  post: 1.0,
  story: 0.55,
  video: 1.6,
  short: 1.2,
  other: 1.0,
};

export function calculateCollabRate(input: RateCalcInput): RateCalcResult {
  if (input.followersSelfReported !== null) {
    if (!Number.isFinite(input.followersSelfReported) || input.followersSelfReported < 0) {
      return { ok: false, error: "invalid_followers" };
    }
  }
  if (input.engagementRateBps !== null) {
    if (
      !Number.isInteger(input.engagementRateBps) ||
      input.engagementRateBps < 0 ||
      input.engagementRateBps > 10000
    ) {
      return { ok: false, error: "invalid_engagement" };
    }
  }

  const base = PLATFORM_BASE[input.platform] * CONTENT_MULT[input.contentType];
  const followers = input.followersSelfReported ?? 5_000;
  const engBps = input.engagementRateBps ?? 200;
  // CPM-ish: base * log10(followers) * engagement factor
  const reachFactor = Math.log10(Math.max(followers, 100)) / Math.log10(10_000);
  const engFactor = 0.7 + (engBps / 10000) * 2.5;
  const mid = Math.round(base * reachFactor * engFactor);
  const suggested = Math.max(500_00, mid);
  const bandLow = Math.round(suggested * 0.75);
  const bandHigh = Math.round(suggested * 1.35);

  return {
    ok: true,
    suggestedRateMinor: suggested,
    currency: "INR",
    bandLowMinor: bandLow,
    bandHighMinor: bandHigh,
    method: "heuristic_v1_log_followers_x_engagement",
    disclaimer:
      "Estimate only from self-reported inputs — not verified reach, not a marketplace quote, not Influish pricing.",
  };
}

export function formatInrMinor(minor: number): string {
  return `₹${(minor / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}
