import { NextResponse } from "next/server";
import { prepareInvitation } from "@/lib/campaigns";

export const runtime = "nodejs";

/** Creator invitations — fail-closed; opt-in + duplicate + rate limit enforced. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const payload = (body ?? {}) as {
    campaignId?: string;
    creatorProfileId?: string;
    message?: string | null;
    creator?: { profileId: string; directoryOptIn: boolean; status: string } | null;
    recentInviteCount?: number;
  };

  const result = prepareInvitation({
    draft: {
      campaignId: payload.campaignId ?? "",
      creatorProfileId: payload.creatorProfileId ?? "",
      message: payload.message,
    },
    creator: payload.creator ?? null,
    existing: [],
    recentInviteCount: payload.recentInviteCount ?? 0,
  });

  if (!result.ok) {
    const status =
      result.error === "campaign_invitations_gated" || result.error === "rate_limited"
        ? 403
        : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({ ok: true, value: result.value });
}
