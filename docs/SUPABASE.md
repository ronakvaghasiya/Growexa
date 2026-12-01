# Supabase setup (SCRUM-59)

| Field | Value |
| --- | --- |
| Updated | 2026-12-01 |
| Ticket | SCRUM-59 (T-035) |
| Status | Local config + migrations ready; cloud project **blocked** |

## What is in-repo

- `supabase/config.jsonc` — local CLI project (`project_id: Growexa`)
- `supabase/migrations/*` — reproducible schema + RLS
- `supabase/seed.sql` — empty seed placeholder
- App env templates with optional Supabase URL/anon key; service role **server-only**

## Local start (human machine with Docker)

```bash
# Requires Docker daemon access
npx supabase start
npx supabase status -o env   # copy URL + anon + service_role into app .env.local
npx supabase db reset        # applies migrations
```

Never commit `.env.local` or service-role keys.

## Cloud project (human)

1. Create a Supabase project in the Growexa org (do **not** invent project IDs here).
2. Put URL + anon key in each app `.env.local` as `NEXT_PUBLIC_SUPABASE_*`.
3. Put service role only in server env / secret store as `SUPABASE_SERVICE_ROLE_KEY`.
4. Link and push: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
5. Enable Email auth; Google OAuth when Google Cloud credentials exist (see `docs/AUTH.md`).

## Security posture

- Anon key may be public; service role never ships to the browser.
- RLS is force-enabled on tenant tables; anon has no policies.
- Apps refuse privileged routes when Supabase env is missing.

## Blockers (this environment)

- Docker socket permission denied → `supabase start` not verified here.
- No cloud project / keys provisioned → live auth E2E pending human keys.
