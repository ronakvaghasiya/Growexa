# Commercial Batch 7 evidence

Commercial readiness (2026-12-02) — **no live Meta / Razorpay / marketplace / campaign flips**.

## Shipped

| Item | Path / note |
| --- | --- |
| Funnel events | `@growexa/analytics` — `auth.signup`, `onboarding.completed`, `billing.subscription_intent` |
| Emit hooks | Onboarding RPC success; subscription “Record plan interest” |
| ₹0-honest metrics | Admin `/admin/commercial` via `buildCommercialReadinessMetrics` |
| Pricing draft label | Website `/pricing` — “Draft — prices not approved”; homepage still no list ₹ |
| Razorpay sandbox checklist | `docs/PROVIDER_APPROVALS.md` |
| Staging CRM/agency + SMTP | Same doc + `docs/INTEGRATION_VERIFICATION.md` Batch 7 section |

## Owner gates still open

- Founder + CA → `GROWEXA_PRICES_APPROVED`
- Razorpay **test** keys in staging (then sandbox smoke)
- Cloud `db push` + SMTP for invite email
- Brand lock / visual approval

Optional screenshots of `/admin/commercial` and `/pricing` may be added after local seed. Do not invent GMV or claim production-ready.
