# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic focus:** Next board work after SCRUM-8 local close — prefer SCRUM-22 Security human gates / SCRUM-9 website as decided by founder
- **Paused / waiting:** SCRUM-22 GST/licensing/IP/backup human blockers; SCRUM-23 staging/prod/DNS children blocked on host secrets + owner approval; SCRUM-24 founder/sales marketing children
- **Recently Done:** SCRUM-8 Database & Auth (**local AC verified**; Google OAuth secrets + cloud SMTP still human for prod); SCRUM-20 agency scaffolding; SCRUM-19 campaign scaffolding; SCRUM-18 regional media; SCRUM-17 marketplace; SCRUM-21 Analytics; SCRUM-24 marketing kit (code); SCRUM-23 testing; SCRUM-16 Billing → SCRUM-11 Admin
- **Next (board):** Remaining board largely human gates (cloud Supabase optional, OAuth/SMTP, deploy secrets)
- **MVP bias:** Agency services + Lead CRM pilot remains primary; live Meta/billing/GA4/marketplace/campaigns stay fail-closed without credentials + approvals

## Decisions (active)

- pnpm + Turborepo monorepo
- Apps: website / dashboard / admin
- Shared `@growexa/ui` + `@growexa/auth` + `@growexa/env` + `@growexa/security` + `@growexa/billing` + `@growexa/observability` + `@growexa/analytics`
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS
- **Marketplace (SCRUM-17):** schema + gated UI/API scaffolding; `marketplaceLive=false`; no fabricated listings/GMV/commissions (`docs/MARKETPLACE.md`)
- **Regional media (SCRUM-18):** schema + gated UI/API scaffolding; `regionalMediaLive=false`; Gujarat taxonomy only (no seed pages/GMV); GST honest (`docs/REGIONAL_MEDIA.md`)
- **Agency (SCRUM-20):** schema + UI/API scaffolding; `agencyClientsLive=true`; explicit client links/team/permissions/tasks/approvals/reports/branding/quotas; no fabricated clients/metrics (`docs/AGENCY.md`)
- **Campaigns (SCRUM-19):** schema + gated UI/API scaffolding; `campaignsLive=false`; no fabricated campaigns/metrics/GMV/settlements (`docs/CAMPAIGNS.md`)
- **Analytics (SCRUM-21):** `@growexa/analytics` event ingest + role dashboards + weekly/PDF/email + revenue; GA4/Meta/email fail-closed (`docs/ANALYTICS.md`)
- **Marketing (SCRUM-24):** Positioning/brand drafts in `docs/marketing/`; website Plausible analytics fail-closed without `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`; lead magnet at `/resources`; pricing stays inquiry; no fabricated social proof
- **Testing:** Node `tsx --test` unit runner; `tests/integration` contracts; Playwright in `e2e/` (CI website project); live auth E2E gated on `E2E_SUPABASE_READY`
- **Deploy:** Health at `/api/health`; staging/production GitHub Environment gates fail-closed without secrets; no invented deploy credentials (`docs/DEPLOYMENT.md`, `docs/DOMAINS.md`, `docs/MONITORING.md`)
- Security: shared rate-limit, validation, credential seal/rotate, webhook HMAC, CSP headers (`docs/SECURITY.md`)
- Admin shell at `/admin/*` (legacy `/privileged` redirects); platform admin roles: super_admin / support / moderation / finance
- **Billing scaffolding** fail-closed without Razorpay keys + price approval
- Lead CRM / AI Studio / IG / WA scaffolding as previously shipped — live sends gated

## Blockers

- Optional cloud Supabase project + `link`/`db push` (human) — local stack verified; see `docs/SUPABASE.md`
- Staging/production host secrets + DNS ownership (human) — SCRUM-285/286/287/288
- Google OAuth client credentials (human) — SCRUM-66 code ready; provider off until secrets
- Cloud SMTP + Auth email templates (human) — local Mailpit/autoconfirm verified
- Optional: `OPENAI_API_KEY`, `RESEND_API_KEY`, `N8N_LEAD_WEBHOOK_*`, Meta/WA credentials, GA4 credentials
- Razorpay keys + founder/CA price lock for live charges
- Marketplace / regional-media / campaigns live flip + settlement/GST-TDS review before go-live
- Authorized Gujarat media directory source + written permission (SCRUM-227)
- **B-GST-1**, **B-N8N-1**, **B-IP-1**, **B-BACKUP-1** human reviews
- **B-MKT-289..304:** founder brand/domain/TM approvals; publish socials; real discovery/pilots; legal on proposals; referral payouts; revenue ledger (see `docs/marketing/`)

## Next action

- Local SCRUM-8 stack is up (`sg docker` + app `.env.local`); set `E2E_SUPABASE_READY=1` for live browser E2E when desired
- Keep campaigns / regional media / creator marketplace live flags off until founder approval + providers
- Keep SCRUM-23 deploy tickets In Progress until secrets/DNS/owner approval
