# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic:** SCRUM-12 — AI Lead Management & CRM (**Done**)
- **Also open:** SCRUM-8 — Database & Authentication (**In Progress** — blocked children need Docker + human keys)
- **Next (board order):** SCRUM-13 — AI Studio (p1; confirm vs MVP bias before starting)
- **MVP bias:** Agency services + Lead CRM pilot (locked)

## Decisions (active)

- pnpm + Turborepo monorepo
- Apps: website / dashboard / admin
- Shared `@growexa/ui` + `@growexa/auth` + `@growexa/env`
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS
- Admin shell at `/admin/*` (legacy `/privileged` redirects); platform admin roles: super_admin / support / moderation / finance
- Marketplace / billing / finance / payments admin surfaces: gated unavailable (no fake metrics or live charges)
- Dashboard chrome: role-aware nav + feature gates; creator/brand empty (no fake metrics)
- Workspace switcher = authorized org memberships (cookie `gx_workspace`); client roster gated until CRM schema
- **Lead CRM live** (`leadCrmLive=true`): list/detail/pipeline/follow-ups/reports/import/export/ingest
- AI qualification / follow-up email / n8n outbound gated until `OPENAI_API_KEY` / `RESEND_API_KEY` / `N8N_LEAD_WEBHOOK_*` set — no fake scores or “connected” states
- Deterministic lead scoring rubric only; optional validated AI intent can add bounded points
- Public pricing = inquiry CTA only until founder + CA approve list prices
- Contact enquiries persist to local `.data/` and/or optional `CONTACT_WEBHOOK_URL` / CRM ingest env trio

## Blockers

- Cloud Supabase project + keys (human) — SCRUM-8 remainder; admin/dashboard reads fail closed without keys
- Docker socket denied here → `supabase start` / apply migrations incl. `20251201230000_lead_crm.sql` not verified in this environment
- Google OAuth client credentials (human)
- Optional: `OPENAI_API_KEY`, `RESEND_API_KEY`, `N8N_LEAD_WEBHOOK_URL` + `N8N_LEAD_WEBHOOK_SECRET` for gated CRM add-ons
- Billing / notifications / OAuth / marketplace / payments backends not shipped (UI gated empty)
- Founder PRD/brand approval (design tokens provisional)
- Legal review for Privacy/Terms drafts (pages marked draft)
- SCRUM-271 employer/IP review still To Do (policy gate)

## Next action

- Confirm whether to start **SCRUM-13 — AI Studio** or skip to a higher-MVP epic
- Parallel: human unblocks SCRUM-8 secrets/Docker; apply `20251201230000_lead_crm.sql`
