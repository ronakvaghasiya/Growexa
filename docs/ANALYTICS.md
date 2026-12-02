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

## Funnel events (Batch 7)

| Event | When emitted | Notes |
| --- | --- | --- |
| `auth.signup` | After `complete_role_onboarding` (org exists) | Pre-org account creation is counted via `profiles`, not events |
| `onboarding.completed` | Same path | Properties: `role` only (no PII) |
| `billing.subscription_intent` | `/app/settings/subscription` “Record plan interest” | Honest intent while checkout gated |
| `billing.subscription_event` | Existing schema | Live subscription lifecycle when billing persists events |

Best-effort persist via `recordProductAnalyticsEvent` — never blocks UX. Admin totals use table counts (`/admin/commercial`), not invented event rollups.

## Commercial readiness metrics

`buildCommercialReadinessMetrics` + admin `/admin/commercial`: acquisition, activation, conversion, subscriptions, subscription revenue (paid invoices → ₹0 when empty), marketplace fees (ledger → ₹0), agency revenue / API INR cost / gross / net → **Unavailable** without ledgers.

## Provenance

Every metric is `verified`, `estimated`, or `unavailable`. Marketplace GMV stays `unavailable` until marketplace live + verified ledger.
