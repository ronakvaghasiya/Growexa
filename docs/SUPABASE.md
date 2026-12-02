# Supabase setup (SCRUM-59)

| Field | Value |
| --- | --- |
| Updated | 2026-12-02 |
| Ticket | SCRUM-59 (T-035) |
| Status | **Local stack verified** — `npx supabase start` + migrations applied |

## What is in-repo

- `supabase/config.jsonc` — local CLI project (`project_id: Growexa`; JSONC is the CLI 3.x format — there is no `config.toml`). Auth MFA TOTP `enroll_enabled` / `verify_enabled` are **true** (admin AAL2).
- `supabase/.env.example` — Google OAuth env var names; copy to gitignored `supabase/.env`
- `supabase/migrations/*` — reproducible schema + RLS (ordered SQL files)
- `supabase/seed.sql` — SQL placeholder (no auth users / no fake leads)
- `supabase/.env.seed.example` → gitignored `supabase/.env.seed` for Auth Admin local seed
- `pnpm seed:local` — operator + one empty agency|business tenant (no leads/GMV)
- App env templates with optional Supabase URL/anon key; service role **server-only**

## Verified (2026-12-02 agent machine)

| Check | Result |
| --- | --- |
| Docker group | `cp` ∈ `docker` (gid 126); current login shell may still need `sg docker` / re-login |
| `sg docker -c 'docker info'` | **ok** |
| `sg docker -c 'npx supabase start'` | **ok** — API `127.0.0.1:54321`, DB `54322`, Studio `54323`, Mailpit `54324` |
| Migrations | All applied on start (init → agency_management) |
| App `.env.local` (website/dashboard/admin) | URL + anon synced from `supabase status` (**not committed**). Service role on **dashboard/admin only** (website schema has no privileged key). |
| Stopped services | `imgproxy`, `pooler` — **not required** for SCRUM-8 AC (pooler disabled in config; imgproxy unused) |
| Key naming | App schemas use legacy `ANON_KEY` / `SERVICE_ROLE_KEY` (CLI also emits publishable/secret aliases; apps map legacy) |

Never invent cloud project IDs. Local keys come only from `npx supabase status -o env`.

## Local Auth seed (Batch E — CRM / admin E2E)

Authorized **dev-only** fixtures via Auth Admin API. Not customers, not pilots. No leads, clients, GMV, or marketplace rows.

```bash
npx supabase start
# ensure apps/dashboard/.env.local has local URL + service role
cp supabase/.env.seed.example supabase/.env.seed   # gitignored
# fill passwords + emails in supabase/.env.seed (never commit)
pnpm seed:local
```

Var names only (values stay in gitignored `supabase/.env.seed`):

| Var | Purpose |
| --- | --- |
| `SEED_SUPABASE_URL` | Local API (`http://127.0.0.1:54321`); falls back to `NEXT_PUBLIC_SUPABASE_URL` |
| `SEED_SUPABASE_SERVICE_ROLE_KEY` | Service role; falls back to `SUPABASE_SERVICE_ROLE_KEY` |
| `SEED_OPERATOR_EMAIL` / `SEED_OPERATOR_PASSWORD` | Platform operator → `platform_admins` |
| `SEED_OPERATOR_DISPLAY_NAME` | Optional display name |
| `SEED_TENANT_EMAIL` / `SEED_TENANT_PASSWORD` | Empty tenant owner (CRM E2E) |
| `SEED_TENANT_DISPLAY_NAME` | Optional |
| `SEED_TENANT_ORG_NAME` | Org label (script appends `(local seed)`) |
| `SEED_TENANT_ORG_TYPE` | `agency` or `business` |

Script refuses non-localhost URLs. Passwords are never printed. Admin UI still needs MFA AAL2 after operator login (enroll QR/secret on `/mfa`; see `docs/AUTH.md`). After changing MFA flags in `config.jsonc`, restart with `npx supabase stop && npx supabase start`.

## Human notes

### A) Local Docker

```bash
# if docker.sock permission denied in a fresh shell:
newgrp docker   # or: sg docker -c '…'
docker info
cd /path/to/Growexa
npx supabase start
npx supabase status -o env   # copy URL + anon + service_role into app .env.local
# migrations already run on start; to re-apply:
npx supabase db reset
```

Never commit `.env.local` or service-role keys.

### B) Cloud Supabase (alternative / prod)

1. Create a Supabase project in the Growexa org (do **not** invent project IDs here).
2. Put URL + anon key in each app `.env.local` as `NEXT_PUBLIC_SUPABASE_*`.
3. Put service role only in server env / secret store as `SUPABASE_SERVICE_ROLE_KEY`.
4. Link and push: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
5. Enable Email auth; Google OAuth when Google Cloud credentials exist (see `docs/AUTH.md`).
6. Configure SMTP / email templates for verify + password reset (local uses Mailpit; cloud needs real SMTP).

Required env vars (names only):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)

## Security posture

- Anon key may be public; service role never ships to the browser.
- RLS is force-enabled on tenant tables; anon has no policies.
- Apps refuse privileged routes when Supabase env is missing (`resolveAuthGate` fail-closed).
