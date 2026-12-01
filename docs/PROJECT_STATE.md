# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic:** SCRUM-13 — AI Studio (**Done** — founder-confirmed despite MVP bias)
- **Also open:** SCRUM-8 — Database & Authentication (**In Progress** — blocked children need Docker + human keys)
- **Next (board order):** SCRUM-14 — Instagram Automation (p1; Meta-scale — confirm vs MVP bias)
- **Prior:** SCRUM-12 — Lead CRM (**Done**)
- **MVP bias:** Agency services + Lead CRM pilot remains primary; AI Studio is explicitly approved exception, still key/credit gated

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

## Blockers

- Cloud Supabase project + keys (human) — SCRUM-8 remainder; admin/dashboard reads fail closed without keys
- Docker socket denied here → `supabase start` / apply migrations incl. `20251201230000_lead_crm.sql` and `20261201110000_ai_studio.sql` not verified in this environment
- Google OAuth client credentials (human)
- Optional: `OPENAI_API_KEY`, `RESEND_API_KEY`, `N8N_LEAD_WEBHOOK_URL` + `N8N_LEAD_WEBHOOK_SECRET` for gated CRM/Studio add-ons
- Billing / notifications / OAuth / marketplace / payments backends not shipped (UI gated empty)
- Founder PRD/brand approval (design tokens provisional)
- Legal review for Privacy/Terms drafts (pages marked draft)
- SCRUM-271 employer/IP review still To Do (policy gate)

## Next action

- Confirm whether to start **SCRUM-14 — Instagram Automation** or skip higher-MVP/security epics (still Meta-adjacent)
- Parallel: human unblocks SCRUM-8 secrets/Docker; apply `20251201230000_lead_crm.sql` + `20261201110000_ai_studio.sql`
