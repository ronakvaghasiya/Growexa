# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Objective:** Full commercial Growexa SaaS (all 20 epics / ~280 tasks). Sprint 17 paid pilot = interim milestone. Revenue target ₹1–5L/mo modeled separately — no guarantees.
- **Batch A (2026-12-02):** Design direction Graphite Signal selected as provisional default; product-facing SCRUM/MVP copy scrub; commercial rule/doc updates; shared token + shell font pass.
- **Batch B (2026-12-02):** Website conversion pass (hero/audiences/pricing/contact); dashboard CRM chrome (leads/pipeline/follow-ups); admin dense tables/filters; website `dev` port-arg launcher.
- **Paused / waiting:** Provider approvals (Meta, Razorpay), cloud secrets/DNS, founder brand lock, GST/n8n/IP human gates, paid pilots (SCRUM-300/304).
- **Recently Done (board):** Website / dashboard / admin shells and many scaffolding epics marked Done historically — treat Done as provisional until Batch A+ audits prove production readiness (no mocks/placeholders).

## Decisions (active)

- pnpm + Turborepo; apps: website / dashboard / admin
- Shared `@growexa/ui` + auth/env/security/billing/observability/analytics packages
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS
- **Design:** Graphite Signal tokens in `@growexa/ui` (Newsreader + Manrope + teal/steel); Harbor Forge documented as alternate; founder brand lock pending
- Live marketplace / regional media / campaigns / Meta messaging / Razorpay charges stay fail-closed without credentials + approvals
- Agency clients + Lead CRM primary live paths when Supabase configured
- No SCRUM/Jira/sprint/debug strings in product UI

## Blockers

- Optional cloud Supabase `link`/`db push` (human)
- Staging/production host secrets + DNS (human)
- Google OAuth / cloud SMTP (human)
- `OPENAI_API_KEY`, Resend, n8n webhooks, Meta/WA, GA4 — optional until features go live
- Razorpay keys + price lock; marketplace/campaign live flips + GST-TDS review
- Authorized Gujarat media directory source (SCRUM-227)
- B-GST-1, B-N8N-1, B-IP-1, B-BACKUP-1 human reviews
- Marketing: brand/domain/TM approvals; real pilots; revenue ledger still ₹0 collected

## Next action

- Batch C: deepen CRM detail/import UX + dashboard shell consistency; admin remaining list pages; founder brand lock; close audit gaps on gated modules (still empty by design until flags/approvals)
- Do not flip live Meta/Razorpay/marketplace without owner + provider approval
- Capture before/after screenshots when browser available
