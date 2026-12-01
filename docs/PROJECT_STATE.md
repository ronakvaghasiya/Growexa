# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic focus:** SCRUM-8 — Database & Authentication (**In Progress** — children 59/64/65/67/68/69 blocked on Docker + human keys; code/docs hardened)
- **Recently Done:** SCRUM-15 WhatsApp, SCRUM-14 Instagram, SCRUM-13 AI Studio, SCRUM-12 Lead CRM, SCRUM-11 Admin
- **Next (board):** prefer **SCRUM-22** Security (p0) while SCRUM-8 waits on human Docker/keys; else SCRUM-16 Billing
- **MVP bias:** Agency services + Lead CRM pilot remains primary; AI Studio + IG/WA scaffolding are explicit exceptions — live Meta sends stay fail-closed

## Decisions (active)

- pnpm + Turborepo monorepo
- Apps: website / dashboard / admin
- Shared `@growexa/ui` + `@growexa/auth` + `@growexa/env`
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS
- Admin shell at `/admin/*` (legacy `/privileged` redirects); platform admin roles: super_admin / support / moderation / finance
- Marketplace / billing / finance / payments admin surfaces: gated unavailable (no fake metrics or live charges)
- Dashboard chrome: role-aware nav + feature gates; creator collabs/automation still gated; **AI Studio live** (`aiStudioLive=true`) with `studio:read` / `studio:generate`
- Workspace switcher = authorized org memberships (cookie `gx_workspace`); client roster gated until CRM schema
- **Lead CRM live** (`leadCrmLive=true`): list/detail/pipeline/follow-ups/reports/import/export/ingest
- AI qualification / Studio generation / follow-up email / n8n outbound gated until `OPENAI_API_KEY` / `RESEND_API_KEY` / `N8N_LEAD_WEBHOOK_*` set — no fake scores or fabricated generation outputs
- AI Studio: shared OpenAI adapter, credit reserve/settle RPCs, generation history, estimated cost monitor (env rate card; not billed)
- Deterministic lead scoring rubric only; optional validated AI intent can add bounded points
- Public pricing = inquiry CTA only until founder + CA approve list prices
- Contact enquiries persist to local `.data/` and/or optional `CONTACT_WEBHOOK_URL` / CRM ingest env trio
- **Instagram automation scaffolding** (`instagramAutomationLive=true`): OAuth/webhook/rules/templates/policy/analytics/disconnect/deletion implemented fail-closed; live sends require Meta credentials + `META_APP_REVIEW_STATUS=approved` + evidence in `docs/META_REVIEW_EVIDENCE.md`. Unsolicited messaging excluded.
- **WhatsApp automation scaffolding** (`whatsappAutomationLive=true`): WABA gates, encrypted connection, signed webhooks, inbox, templates, consent/opt-out, chatbot+KB, handover, cost caps, analytics — fail-closed without WABA/Meta credentials. Unsolicited messaging excluded. See `docs/WHATSAPP_SETUP.md`.

## Blockers

- Cloud Supabase project + keys (human) — SCRUM-8 remainder; admin/dashboard reads fail closed without keys (`apps/*/.env.local` have empty `NEXT_PUBLIC_SUPABASE_*`)
- Docker socket denied (`cp` ∉ `docker` group; no passwordless sudo; rootless not viable without system `uidmap`) → `npx supabase start` fails; see `docs/SUPABASE.md`
- Local Postgres up but no role for `cp` → not a safe migration workaround without sudo
- Google OAuth client credentials (human)
- Optional: `OPENAI_API_KEY`, `RESEND_API_KEY`, `N8N_LEAD_WEBHOOK_URL` + `N8N_LEAD_WEBHOOK_SECRET` for gated CRM/Studio add-ons
- Meta App Review / Business Verification / Advanced Access (**pending**) — B-META-1; no invented tokens
- WABA / phone number / template approvals (**pending**) — B-META-2
- Optional Meta/WA env: `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `IG_TOKEN_ENCRYPTION_KEY` / `WA_TOKEN_ENCRYPTION_KEY`, `WA_PHONE_NUMBER_ID`, `WA_BUSINESS_ACCOUNT_ID`, `WA_ACCESS_TOKEN`
- Billing / notifications / marketplace / payments backends not shipped (UI gated empty)
- Founder PRD/brand approval (design tokens provisional)
- Legal review for Privacy/Terms drafts (pages marked draft)
- SCRUM-271 employer/IP review still To Do (policy gate)
- SCRUM-264 webhook signature utilities still To Do on board — WA reuses Meta `X-Hub-Signature-256` helpers already shipped under Instagram/WhatsApp modules

## Next action

- Human: `sudo usermod -aG docker $USER` (+ re-login) **or** provision cloud Supabase URL/anon/service_role into `.env.local`, then close SCRUM-59→69 live AC
- Meanwhile: start **SCRUM-22** Security (p0) — does not depend on live Supabase E2E
- Optional later: SCRUM-16 Billing; Meta/WABA when product needs live messaging
