export const STUDIO_LANGUAGES = ["en", "hi", "gu"] as const;
export type StudioLanguage = (typeof STUDIO_LANGUAGES)[number];

export const STUDIO_TOOL_IDS = [
  "caption",
  "reel_script",
  "hashtags",
  "content_ideas",
  "content_calendar",
  "ugc_script",
  "campaign_plan",
  "ad_copy",
] as const;

export type StudioToolId = (typeof STUDIO_TOOL_IDS)[number];

export type StudioToolMeta = {
  id: StudioToolId;
  title: string;
  description: string;
  href: string;
  /** Credits reserved per successful generation attempt */
  creditCost: number;
  maxOutputTokens: number;
};

export const STUDIO_TOOLS: readonly StudioToolMeta[] = [
  {
    id: "caption",
    title: "Caption generator",
    description: "Platform-specific captions from topic, audience, tone, and language.",
    href: "/app/creator/studio/caption",
    creditCost: 1,
    maxOutputTokens: 600,
  },
  {
    id: "reel_script",
    title: "Reel script",
    description: "Hook, scenes, narration, and CTA from duration and brief.",
    href: "/app/creator/studio/reel_script",
    creditCost: 2,
    maxOutputTokens: 1_200,
  },
  {
    id: "hashtags",
    title: "Hashtag suggestions",
    description: "Relevant hashtags from niche, language, and platform — no popularity claims.",
    href: "/app/creator/studio/hashtags",
    creditCost: 1,
    maxOutputTokens: 400,
  },
  {
    id: "content_ideas",
    title: "Content ideas",
    description: "Audience-specific concepts with hooks and formats.",
    href: "/app/creator/studio/content_ideas",
    creditCost: 1,
    maxOutputTokens: 900,
  },
  {
    id: "content_calendar",
    title: "Content calendar",
    description: "Dated plan from frequency, channels, and objectives.",
    href: "/app/creator/studio/content_calendar",
    creditCost: 3,
    maxOutputTokens: 1_600,
  },
  {
    id: "ugc_script",
    title: "UGC script",
    description: "Hook, demo, disclosure reminder, and CTA from campaign brief.",
    href: "/app/creator/studio/ugc_script",
    creditCost: 2,
    maxOutputTokens: 1_000,
  },
  {
    id: "campaign_plan",
    title: "Campaign planner",
    description: "Objectives, audience, deliverables, and budget allocation suggestions.",
    href: "/app/creator/studio/campaign_plan",
    creditCost: 3,
    maxOutputTokens: 1_400,
  },
  {
    id: "ad_copy",
    title: "Ad copy",
    description: "Channel-specific headline, body, and CTA variants with length limits.",
    href: "/app/creator/studio/ad_copy",
    creditCost: 1,
    maxOutputTokens: 700,
  },
] as const;

export function getStudioTool(id: string): StudioToolMeta | undefined {
  return STUDIO_TOOLS.find((t) => t.id === id);
}

export function isStudioLanguage(value: string): value is StudioLanguage {
  return (STUDIO_LANGUAGES as readonly string[]).includes(value);
}

export function languageInstruction(lang: StudioLanguage): string {
  switch (lang) {
    case "hi":
      return "Write the primary creative copy in Hindi (Devanagari). Keep JSON keys in English. Preserve Unicode.";
    case "gu":
      return "Write the primary creative copy in Gujarati. Keep JSON keys in English. Preserve Unicode.";
    default:
      return "Write the primary creative copy in English. Keep JSON keys in English.";
  }
}
