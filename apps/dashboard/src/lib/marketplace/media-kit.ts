import { createHash, randomBytes } from "node:crypto";
import type { CreatorMetric, PublicCreatorProfile } from "./types";
import { isDirectoryEligible, toPublicProfile } from "./profile";
import type { OwnerCreatorProfile } from "./types";

export type MediaKitPayload = {
  profile: PublicCreatorProfile;
  metrics: Array<{
    platform: string;
    metricKey: string;
    metricValue: number | null;
    source: CreatorMetric["source"];
    measuredAt: string | null;
    /** Explicit source label for UI — never invent verified badges */
    sourceLabel: string;
  }>;
  generatedAt: string;
};

export function buildMediaKit(input: {
  profile: OwnerCreatorProfile;
  metrics: CreatorMetric[];
  /** Only include metrics the viewer is allowed to see */
  includeSelfReported: boolean;
  now?: Date;
}): MediaKitPayload {
  const profile = toPublicProfile(input.profile);
  const metrics = input.metrics
    .filter((m) => input.includeSelfReported || m.source !== "self_reported")
    .map((m) => ({
      platform: m.platform,
      metricKey: m.metricKey,
      metricValue: m.metricValue,
      source: m.source,
      measuredAt: m.measuredAt,
      sourceLabel:
        m.source === "verified_provider"
          ? "Verified provider"
          : m.source === "admin"
            ? "Admin verified"
            : "Self-reported",
    }));

  return {
    profile,
    metrics,
    generatedAt: (input.now ?? new Date()).toISOString(),
  };
}

export function createShareToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  return { token, tokenHash };
}

export function hashShareToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isShareActive(input: {
  revokedAt: string | null;
  expiresAt: string | null;
  now?: Date;
}): boolean {
  if (input.revokedAt) return false;
  if (!input.expiresAt) return true;
  const now = input.now ?? new Date();
  return new Date(input.expiresAt).getTime() > now.getTime();
}

export function canIssuePublicMediaKit(profile: PublicCreatorProfile): boolean {
  return isDirectoryEligible(profile) || profile.visibility === "public";
}
