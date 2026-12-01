import { redactRecord, structuredChat, type AiChatResult, type EnvMap } from "../ai/openai";
import {
  getStudioTool,
  languageInstruction,
  type StudioLanguage,
  type StudioToolId,
} from "./tools";

const SAFETY =
  "Do not invent factual claims, popularity metrics, guaranteed reach, ROI, or unsupported product claims. Label uncertain guidance as suggestions. No PII.";

function asString(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return null;
  return t.slice(0, max);
}

function asStringArray(v: unknown, maxItems: number, maxLen: number): string[] | null {
  if (!Array.isArray(v)) return null;
  const out: string[] = [];
  for (const item of v.slice(0, maxItems)) {
    const s = asString(item, maxLen);
    if (s) out.push(s);
  }
  return out.length ? out : null;
}

export type CaptionOutput = {
  platform: string;
  captions: string[];
  notes: string;
};

export type ReelScriptOutput = {
  durationSecondsApprox: number;
  durationLabel: string;
  hook: string;
  scenes: { title: string; narration: string; visual: string }[];
  cta: string;
};

export type HashtagOutput = {
  platform: string;
  hashtags: string[];
  notes: string;
};

export type ContentIdeasOutput = {
  ideas: { title: string; hook: string; format: string }[];
};

export type CalendarOutput = {
  timezone: string;
  items: { date: string; channel: string; title: string; notes: string }[];
};

export type UgcScriptOutput = {
  hook: string;
  productDemo: string;
  disclosureReminder: string;
  cta: string;
};

export type CampaignPlanOutput = {
  objectives: string[];
  audience: string;
  deliverables: string[];
  budgetAllocation: { label: string; amount: number; percent: number }[];
  budgetTotal: number;
  assumptions: string[];
  disclaimer: string;
};

export type AdCopyOutput = {
  channel: string;
  variants: { headline: string; body: string; cta: string }[];
  lengthNotes: string;
};

export type StudioOutputByTool = {
  caption: CaptionOutput;
  reel_script: ReelScriptOutput;
  hashtags: HashtagOutput;
  content_ideas: ContentIdeasOutput;
  content_calendar: CalendarOutput;
  ugc_script: UgcScriptOutput;
  campaign_plan: CampaignPlanOutput;
  ad_copy: AdCopyOutput;
};

export type GeneratorInput = {
  tool: StudioToolId;
  language: StudioLanguage;
  fields: Record<string, string>;
};

function parseCaption(raw: unknown): CaptionOutput | null {
  const o = raw as Record<string, unknown>;
  const platform = asString(o.platform, 40);
  const captions = asStringArray(o.captions, 5, 500);
  const notes = asString(o.notes, 400) ?? "";
  if (!platform || !captions) return null;
  return { platform, captions, notes };
}

function parseReel(raw: unknown): ReelScriptOutput | null {
  const o = raw as Record<string, unknown>;
  const durationSecondsApprox = Number(o.durationSecondsApprox);
  const durationLabel = asString(o.durationLabel, 40);
  const hook = asString(o.hook, 240);
  const cta = asString(o.cta, 240);
  if (!Number.isFinite(durationSecondsApprox) || !durationLabel || !hook || !cta) return null;
  if (!Array.isArray(o.scenes) || o.scenes.length === 0) return null;
  const scenes: ReelScriptOutput["scenes"] = [];
  for (const s of o.scenes.slice(0, 8)) {
    const row = s as Record<string, unknown>;
    const title = asString(row.title, 80);
    const narration = asString(row.narration, 400);
    const visual = asString(row.visual, 240);
    if (!title || !narration || !visual) return null;
    scenes.push({ title, narration, visual });
  }
  return {
    durationSecondsApprox: Math.max(5, Math.min(180, Math.round(durationSecondsApprox))),
    durationLabel,
    hook,
    scenes,
    cta,
  };
}

function parseHashtags(raw: unknown): HashtagOutput | null {
  const o = raw as Record<string, unknown>;
  const platform = asString(o.platform, 40);
  const hashtags = asStringArray(o.hashtags, 30, 60);
  const notes = asString(o.notes, 400) ?? "";
  if (!platform || !hashtags) return null;
  // Strip fabricated metric-looking suffixes
  const cleaned = hashtags.map((h) => h.replace(/\s*\(?\d+(\.\d+)?[kKmM]?\s*(posts|uses)?\)?/g, "").trim());
  return { platform, hashtags: cleaned.filter(Boolean), notes };
}

function parseIdeas(raw: unknown): ContentIdeasOutput | null {
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.ideas)) return null;
  const ideas: ContentIdeasOutput["ideas"] = [];
  const seen = new Set<string>();
  for (const item of o.ideas.slice(0, 8)) {
    const row = item as Record<string, unknown>;
    const title = asString(row.title, 120);
    const hook = asString(row.hook, 240);
    const format = asString(row.format, 80);
    if (!title || !hook || !format) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    ideas.push({ title, hook, format });
  }
  return ideas.length ? { ideas } : null;
}

function parseCalendar(raw: unknown): CalendarOutput | null {
  const o = raw as Record<string, unknown>;
  const timezone = asString(o.timezone, 64);
  if (!timezone || !Array.isArray(o.items)) return null;
  const items: CalendarOutput["items"] = [];
  for (const item of o.items.slice(0, 31)) {
    const row = item as Record<string, unknown>;
    const date = asString(row.date, 32);
    const channel = asString(row.channel, 40);
    const title = asString(row.title, 120);
    const notes = asString(row.notes, 240) ?? "";
    if (!date || !channel || !title) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    items.push({ date, channel, title, notes });
  }
  return items.length ? { timezone, items } : null;
}

function parseUgc(raw: unknown): UgcScriptOutput | null {
  const o = raw as Record<string, unknown>;
  const hook = asString(o.hook, 240);
  const productDemo = asString(o.productDemo, 800);
  const disclosureReminder = asString(o.disclosureReminder, 400);
  const cta = asString(o.cta, 240);
  if (!hook || !productDemo || !disclosureReminder || !cta) return null;
  return { hook, productDemo, disclosureReminder, cta };
}

function parseCampaign(raw: unknown): CampaignPlanOutput | null {
  const o = raw as Record<string, unknown>;
  const objectives = asStringArray(o.objectives, 6, 160);
  const audience = asString(o.audience, 400);
  const deliverables = asStringArray(o.deliverables, 10, 160);
  const assumptions = asStringArray(o.assumptions, 8, 240) ?? [];
  const disclaimer =
    asString(o.disclaimer, 400) ??
    "Suggestions only — no guaranteed reach, conversions, or ROI.";
  const budgetTotal = Number(o.budgetTotal);
  if (!objectives || !audience || !deliverables || !Number.isFinite(budgetTotal) || budgetTotal <= 0) {
    return null;
  }
  if (!Array.isArray(o.budgetAllocation) || o.budgetAllocation.length === 0) return null;
  const budgetAllocation: CampaignPlanOutput["budgetAllocation"] = [];
  let sum = 0;
  for (const row of o.budgetAllocation.slice(0, 8)) {
    const r = row as Record<string, unknown>;
    const label = asString(r.label, 80);
    const amount = Number(r.amount);
    const percent = Number(r.percent);
    if (!label || !Number.isFinite(amount) || amount < 0 || !Number.isFinite(percent)) return null;
    sum += amount;
    budgetAllocation.push({
      label,
      amount: Math.round(amount * 100) / 100,
      percent: Math.round(percent * 10) / 10,
    });
  }
  // Reconcile totals within 1%
  if (Math.abs(sum - budgetTotal) > Math.max(1, budgetTotal * 0.01)) return null;
  return {
    objectives,
    audience,
    deliverables,
    budgetAllocation,
    budgetTotal: Math.round(budgetTotal * 100) / 100,
    assumptions,
    disclaimer,
  };
}

function parseAdCopy(raw: unknown): AdCopyOutput | null {
  const o = raw as Record<string, unknown>;
  const channel = asString(o.channel, 40);
  const lengthNotes = asString(o.lengthNotes, 240) ?? "";
  if (!channel || !Array.isArray(o.variants)) return null;
  const variants: AdCopyOutput["variants"] = [];
  for (const item of o.variants.slice(0, 5)) {
    const row = item as Record<string, unknown>;
    const headline = asString(row.headline, 90);
    const body = asString(row.body, 300);
    const cta = asString(row.cta, 40);
    if (!headline || !body || !cta) continue;
    variants.push({ headline, body, cta });
  }
  return variants.length ? { channel, variants, lengthNotes } : null;
}

export const OUTPUT_PARSERS: {
  [K in StudioToolId]: (raw: unknown) => StudioOutputByTool[K] | null;
} = {
  caption: parseCaption,
  reel_script: parseReel,
  hashtags: parseHashtags,
  content_ideas: parseIdeas,
  content_calendar: parseCalendar,
  ugc_script: parseUgc,
  campaign_plan: parseCampaign,
  ad_copy: parseAdCopy,
};

function required(fields: Record<string, string>, keys: string[]): string | null {
  for (const k of keys) {
    if (!fields[k]?.trim()) return `Missing ${k}`;
  }
  return null;
}

export function validateGeneratorInput(input: GeneratorInput): string | null {
  const tool = getStudioTool(input.tool);
  if (!tool) return "Unknown tool";
  const f = input.fields;
  switch (input.tool) {
    case "caption":
      return required(f, ["topic", "audience", "tone", "platform"]);
    case "reel_script":
      return required(f, ["brief", "durationSeconds"]);
    case "hashtags":
      return required(f, ["niche", "platform"]);
    case "content_ideas":
      return required(f, ["brief", "audience"]);
    case "content_calendar": {
      const base = required(f, ["objective", "channels", "frequency", "startDate", "endDate", "timezone"]);
      if (base) return base;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f.startDate!) || !/^\d{4}-\d{2}-\d{2}$/.test(f.endDate!)) {
        return "Invalid date range";
      }
      if (f.startDate! > f.endDate!) return "startDate must be <= endDate";
      const days =
        (Date.parse(f.endDate!) - Date.parse(f.startDate!)) / (1000 * 60 * 60 * 24);
      if (days > 31) return "Date range capped at 31 days";
      return null;
    }
    case "ugc_script":
      return required(f, ["brief", "product"]);
    case "campaign_plan":
      return required(f, ["objective", "audience", "budget"]);
    case "ad_copy":
      return required(f, ["offer", "channel", "audience"]);
    default:
      return "Unknown tool";
  }
}

function buildPrompt(input: GeneratorInput): { system: string; user: string } {
  const lang = languageInstruction(input.language);
  const f = redactRecord(input.fields);
  const common = `${SAFETY} ${lang}`;

  switch (input.tool) {
    case "caption":
      return {
        system: `${common} Return JSON {"platform":"...","captions":["..."],"notes":"..."}. 3 captions max. No fabricated stats.`,
        user: JSON.stringify(f),
      };
    case "reel_script":
      return {
        system: `${common} Return JSON {"durationSecondsApprox":n,"durationLabel":"~Ns","hook":"...","scenes":[{"title","narration","visual"}],"cta":"..."}. Duration is approximate.`,
        user: JSON.stringify(f),
      };
    case "hashtags":
      return {
        system: `${common} Return JSON {"platform":"...","hashtags":["#..."],"notes":"..."}. Never invent popularity or volume metrics.`,
        user: JSON.stringify(f),
      };
    case "content_ideas":
      return {
        system: `${common} Return JSON {"ideas":[{"title","hook","format"}]}. Avoid duplicate titles within the response.`,
        user: JSON.stringify(f),
      };
    case "content_calendar":
      return {
        system: `${common} Return JSON {"timezone":"...","items":[{"date":"YYYY-MM-DD","channel","title","notes"}]}. Bound size to the date range. Dates must fall within requested range.`,
        user: JSON.stringify(f),
      };
    case "ugc_script":
      return {
        system: `${common} Return JSON {"hook","productDemo","disclosureReminder","cta"}. Include an explicit paid-partnership / disclosure reminder. No unsupported product claims.`,
        user: JSON.stringify(f),
      };
    case "campaign_plan":
      return {
        system: `${common} Return JSON {"objectives":[],"audience":"...","deliverables":[],"budgetAllocation":[{"label","amount","percent"}],"budgetTotal":n,"assumptions":[],"disclaimer":"..."}. Budget line amounts must sum to budgetTotal. No guaranteed reach or ROI.`,
        user: JSON.stringify(f),
      };
    case "ad_copy":
      return {
        system: `${common} Return JSON {"channel":"...","variants":[{"headline","body","cta"}],"lengthNotes":"..."}. Respect typical channel length limits. Avoid misleading claims.`,
        user: JSON.stringify(f),
      };
  }
}

export async function runStudioGenerator(
  input: GeneratorInput,
  opts?: { env?: EnvMap; fetchImpl?: typeof fetch; timeoutMs?: number },
): Promise<AiChatResult<StudioOutputByTool[StudioToolId]>> {
  const validationError = validateGeneratorInput(input);
  if (validationError) {
    return {
      ok: false,
      gated: false,
      error: validationError,
      errorCode: "invalid_schema",
    };
  }

  const tool = getStudioTool(input.tool)!;
  const { system, user } = buildPrompt(input);
  const parser = OUTPUT_PARSERS[input.tool] as (raw: unknown) => StudioOutputByTool[StudioToolId] | null;

  return structuredChat(
    {
      system,
      user,
      maxOutputTokens: tool.maxOutputTokens,
      temperature: 0.5,
      maxRetries: 1,
    },
    parser,
    opts,
  );
}
