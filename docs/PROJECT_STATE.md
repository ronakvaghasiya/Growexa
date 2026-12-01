# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic:** SCRUM-8 — Database & Authentication (**In Progress** → implementing Done where AC met)
- **Focus:** Local Supabase schema/migrations/RLS + `@growexa/auth` + dashboard/admin auth flows
- **MVP bias:** Agency services + Lead CRM pilot (locked)

## Decisions (active)

- pnpm + Turborepo monorepo
- Apps: website / dashboard / admin
- Shared `@growexa/ui` + `@growexa/auth` + `@growexa/env`
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS

## Blockers

- Cloud Supabase project + keys (human) — do not invent project IDs/secrets
- Docker socket denied here → `supabase start` not verified in this environment
- Google OAuth client credentials (human)
- Founder PRD/brand approval (design tokens provisional)
- SCRUM-271 employer/IP review still To Do (policy gate)

## Next action

- Human: provision Supabase project, copy keys into app `.env.local`, `npx supabase db push`
- Then: epic SCRUM-9 (or next backlog epic after SCRUM-8 closes)
