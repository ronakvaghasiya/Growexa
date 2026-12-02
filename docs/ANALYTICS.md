# Analytics & reporting (SCRUM-21)

Fail-closed product analytics for Growexa. No fabricated reach, GMV, or provider metrics.

## Package

`@growexa/analytics` — event schema, ingest validation, role dashboards, GA4/Meta adapters, weekly reports, PDF export, email delivery, revenue rollups.

## Gates

| Capability | Requirements |
|---|---|
| Event ingest + dashboards | `analyticsLive` feature flag (on for scaffolding) |
| GA4 reporting | `GA4_PROPERTY_ID` + credentials + `GROWEXA_GA4_LIVE=true` |
| Meta insights | Meta app credentials + App Review / `GROWEXA_META_INSIGHTS_LIVE` |
| Report email | `RESEND_API_KEY` + `GROWEXA_EMAIL_FROM` + `GROWEXA_ANALYTICS_EMAIL_LIVE` |

## Schema

Migration `20261202110000_analytics_reporting.sql`:

- `analytics_events` — versioned, tenant-scoped, unique `(organization_id, event_id)`, retention, RLS
- `analytics_report_snapshots` / `analytics_report_deliveries` — idempotent weekly jobs
- `analytics_client_grants` — explicit agency→client grants (no cross-client leakage)

## Provenance

Every metric is `verified`, `estimated`, or `unavailable`. Marketplace GMV stays `unavailable` until marketplace live + verified ledger.
