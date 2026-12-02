# Campaign Management (SCRUM-19)

| Field | Value |
| --- | --- |
| Status | Fail-closed scaffolding (live campaigns pending approvals) |
| Flag | `FEATURE_FLAGS.campaignsLive = false` + `platform_feature_flags.campaigns_live` |
| Migration | `supabase/migrations/20261202140000_campaign_management.sql` |

## What shipped

- Schema: extends `campaigns` + participants, status history, versioned briefs, budget allocations + quote snapshots (INR minor units), invitations, applications + audit history, deliverables + submissions, timeline events, threads/messages/abuse reports, commission rules/snapshots, settlements (idempotent; no escrow), completion reports (null ≠ zero) — all RLS + tenant keys.
- Dashboard: gated brand/creator surfaces + APIs that return honest empty / gated (no fabricated campaigns, metrics, or GMV).
- Domain logic under `apps/dashboard/src/lib/campaigns/` with unit tests for gates, wizard, brief ACL, budget reconcile, invitations, applications, deliverables/approvals, timeline, communication, commission, settlements, reports.

## Surfaces

| Path | Audience |
| --- | --- |
| `/app/brand/campaigns/*` | Brand list, wizard, applications, deliverables, timeline, reports |
| `/app/creator/campaigns` | Creator invitations |
| `/admin/campaigns` | Platform moderation (admin `campaignModerationLive`) |
| `/api/campaigns`, `/api/campaigns/budget`, `/api/campaigns/invitations` | Fail-closed APIs |

## What stays gated

| Surface | Gate |
| --- | --- |
| List / wizard / brief / budget | `campaignsLive` |
| Invitations | `campaignsLive` + `GROWEXA_CAMPAIGN_INVITATIONS_LIVE` |
| Application review | `campaignsLive` + `GROWEXA_CAMPAIGN_APPLICATIONS_LIVE` |
| Deliverables + approvals | `campaignsLive` + `GROWEXA_CAMPAIGN_DELIVERABLES_LIVE` |
| Communication | `campaignsLive` + `GROWEXA_CAMPAIGN_COMMUNICATION_LIVE` |
| Settlements | `campaignsLive` + `GROWEXA_CAMPAIGN_SETTLEMENTS_LIVE` + Razorpay |
| Admin moderation | `ADMIN_FEATURE_FLAGS.campaignModerationLive` |

## Honesty rules

- No seed campaigns, fabricated reach, engagements, or GMV.
- Missing report metrics stay `null` (distinct from zero); self-reported metrics labeled.
- GST quote line stays `gstApplicable=false` with B-GST-2 note until CA review.
- Invitations only to opted-in published creators; duplicates + rate limits enforced.
- Settlements: no internal escrow; verified beneficiary + provider confirmation required.
- Commission snapshots immutable (no retroactive rewrite).

## Blockers for live campaigns

- Founder approval to flip campaign flags (agency Lead CRM remains primary live path until then)
- Cloud Supabase + migrations applied (SCRUM-8 Docker/keys)
- Payment/settlement provider + GST/TDS review (`docs/GST_COMPLIANCE.md` B-GST-2)
- Marketplace maturity for opted-in creator directory (SCRUM-17)
