"use client";

import { useMemo, useState } from "react";
import {
  calculateCollabRate,
  formatInrMinor,
  type RateCalcInput,
} from "@/lib/creator-tools/rate-calculator";

export function RateCalculatorForm() {
  const [platform, setPlatform] = useState<RateCalcInput["platform"]>("instagram");
  const [contentType, setContentType] = useState<RateCalcInput["contentType"]>("reel");
  const [followers, setFollowers] = useState("");
  const [engagement, setEngagement] = useState("");

  const result = useMemo(() => {
    const followersSelfReported = followers.trim() === "" ? null : Number(followers);
    const engagementPct = engagement.trim() === "" ? null : Number(engagement);
    const engagementRateBps =
      engagementPct == null || Number.isNaN(engagementPct)
        ? null
        : Math.round(engagementPct * 100);
    return calculateCollabRate({
      platform,
      contentType,
      followersSelfReported:
        followersSelfReported == null || Number.isNaN(followersSelfReported)
          ? null
          : followersSelfReported,
      engagementRateBps,
    });
  }, [platform, contentType, followers, engagement]);

  return (
    <div className="space-y-4 border-y border-border py-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-ink-muted">Platform</span>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as RateCalcInput["platform"])}
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          >
            <option value="instagram">Instagram</option>
            <option value="youtube">YouTube</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-ink-muted">Content type</span>
          <select
            value={contentType}
            onChange={(e) => setContentType(e.target.value as RateCalcInput["contentType"])}
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          >
            <option value="reel">Reel</option>
            <option value="post">Post</option>
            <option value="story">Story</option>
            <option value="video">Video</option>
            <option value="short">Short</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-ink-muted">Followers (self-reported, optional)</span>
          <input
            type="number"
            min={0}
            value={followers}
            onChange={(e) => setFollowers(e.target.value)}
            placeholder="Leave blank if unknown"
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-ink-muted">Engagement % (optional)</span>
          <input
            type="number"
            min={0}
            max={100}
            step={0.1}
            value={engagement}
            onChange={(e) => setEngagement(e.target.value)}
            placeholder="e.g. 2.5"
            className="mt-1 w-full rounded-md border border-border bg-transparent px-3 py-2"
          />
        </label>
      </div>

      {result.ok ? (
        <div className="space-y-2 text-sm">
          <p className="font-display text-2xl font-semibold">
            {formatInrMinor(result.suggestedRateMinor)}
          </p>
          <p className="text-ink-muted">
            Band {formatInrMinor(result.bandLowMinor)} – {formatInrMinor(result.bandHighMinor)}
          </p>
          <p className="text-ink-muted">{result.disclaimer}</p>
        </div>
      ) : (
        <p className="text-sm text-red-600">{result.error}</p>
      )}
    </div>
  );
}
