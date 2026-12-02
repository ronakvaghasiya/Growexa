# Creator Marketplace (SCRUM-17)

| Field | Value |
| --- | --- |
| Status | Fail-closed scaffolding (live marketplace pending approvals) |
| Flag | `FEATURE_FLAGS.marketplaceLive = false` + `platform_feature_flags.marketplace_live` |
| Migration | `supabase/migrations/20261202120000_creator_marketplace.sql` |

## What shipped

- Schema: profiles, categories, metrics (null ≠ zero), services (INR minor units), campaign applications, brand shortlist, media-kit shares, verification requests, earnings ledger, reviews — all RLS + tenant keys.
- Dashboard: gated creator/brand surfaces + discovery API that returns honest empty / gated (no fabricated listings, GMV, or commissions).
- Domain logic under `apps/dashboard/src/lib/marketplace/` with unit tests for visibility, filters, duplicates, earnings empty ledger, verification badges.

## What stays gated

| Surface | Gate |
| --- | --- |
| Directory / profile mutations | `marketplaceLive` |
| Campaign applications | `marketplaceLive` + `GROWEXA_MARKETPLACE_APPLICATIONS_LIVE` + accepting campaign |
| Settlement / payouts | `GROWEXA_MARKETPLACE_SETTLEMENT_LIVE` + Razorpay + billing approvals |
| Admin verification queue | `marketplaceLive` + `verificationQueueLive` |

## Honesty rules

- No seed creators, rates, followers, or GMV.
- Private contact fields never appear on public/directory DTOs.
- Self-reported metrics are labeled; verified badge only when status = `approved`.
- Earnings zeros mean empty ledger — not invented balances.

## Blockers for live marketplace

- Founder approval to flip marketplace flags (agency Lead CRM remains primary live path until then)
- Cloud Supabase + migrations applied (SCRUM-8 Docker/keys)
- Campaign backend maturity for applications
- Payment/settlement provider + GST/TDS review (`docs/GST_COMPLIANCE.md` B-GST-2)
