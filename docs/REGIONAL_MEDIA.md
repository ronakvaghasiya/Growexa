# Regional Media Marketplace (SCRUM-18)

| Field | Value |
| --- | --- |
| Status | Fail-closed scaffolding (live regional marketplace pending approvals) |
| Flag | `FEATURE_FLAGS.regionalMediaLive = false` + `platform_feature_flags.regional_media_live` |
| Migration | `supabase/migrations/20261202130000_regional_media.sql` |

## What shipped

- Schema: media pages (unique platform+handle), multi-region membership, ownership verification (private evidence), INR services with versioning, campaign selections/quotes/bookings, publication proofs, campaign reports, authorized import batches — all RLS + tenant keys.
- Gujarat city/region taxonomy seeded as canonical IDs (`in-gj-*`) — not media page listings.
- Dashboard: gated brand/agency/media-owner surfaces + APIs that return honest empty / gated (no fabricated listings, GMV, or reach).
- Domain logic under `apps/dashboard/src/lib/regional-media/` with unit tests for gates, regions, registration, verification, filters, pricing, selection, budget, booking, proof, reports, import.

## Surfaces

| Path | Audience |
| --- | --- |
| `/app/brand/regional-media/*` | Brand directory, selection, budget, bookings, reports |
| `/app/media/*` | Media owner registration, verification, services, proof |
| `/app/regional-media` | Agency/business directory |
| `/admin/media` | Platform moderation / import (admin flag) |
| `/api/regional-media/{directory,register,budget,import}` | Fail-closed APIs |

## What stays gated

| Surface | Gate |
| --- | --- |
| Directory / registration / services / proof / reports | `regionalMediaLive` |
| Bookings + owner accept | `regionalMediaLive` + `GROWEXA_REGIONAL_MEDIA_BOOKINGS_LIVE` |
| Payments | bookings gate + `GROWEXA_REGIONAL_MEDIA_PAYMENTS_LIVE` + Razorpay + owner accept |
| Authorized import | `regionalMediaLive` + `GROWEXA_REGIONAL_MEDIA_IMPORT_LIVE` |
| Admin media queue | `ADMIN_FEATURE_FLAGS.regionalMediaLive` |

## Honesty rules

- No seed media pages, rates, reach, or GMV.
- Private contact + evidence paths never appear on public/directory DTOs.
- Verified badge only when ownership verification status = `approved`.
- GST quote line stays `gstApplicable=false` with explicit B-GST-2 note until CA review.
- Import requires source name, date, and permission note — no scraping.
- Missing report metrics stay `null` (distinct from zero).

## Blockers for live regional media

- Founder approval to flip regional media flags (agency Lead CRM remains primary live path until then)
- Cloud Supabase + migrations applied (SCRUM-8 Docker/keys)
- Authorized Gujarat directory data source + written permission
- Payment/settlement provider + GST/TDS review (`docs/GST_COMPLIANCE.md` B-GST-2)
