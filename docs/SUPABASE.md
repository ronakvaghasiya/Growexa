# Supabase setup (SCRUM-59)

| Field | Value |
| --- | --- |
| Updated | 2026-12-01 |
| Ticket | SCRUM-59 (T-035) |
| Status | Local config + migrations ready; **live start still blocked** |

## What is in-repo

- `supabase/config.jsonc` — local CLI project (`project_id: Growexa`)
- `supabase/migrations/*` — reproducible schema + RLS (11 ordered SQL files)
- `supabase/seed.sql` — empty seed placeholder
- App env templates with optional Supabase URL/anon key; service role **server-only**

## Re-verified blockers (2026-12-01 agent machine)

| Check | Result |
| --- | --- |
| `docker info` | **permission denied** on `unix:///var/run/docker.sock` (`root:docker`, mode `660`) |
| User groups | `cp` **not** in `docker` (group gid 126 is empty) |
| Passwordless sudo | **no** (`sudo -n` requires password) |
| Rootless Docker | **not viable** here — `newuidmap`/`newgidmap` not installed system-wide; user-extracted setuid bits are ineffective without root-owned install |
| Local Postgres 16 | daemon up on `127.0.0.1:5432`, but role `cp` does not exist and peer/sudo access denied — **cannot** apply migrations as a safe workaround |
| App `.env.local` | present but `NEXT_PUBLIC_SUPABASE_*` / `SUPABASE_SERVICE_ROLE_KEY` **empty** |
| `npx supabase start` | fails: `DockerLifecycleInspectError` / permission denied |

**Do not invent** cloud project IDs, anon keys, or service-role keys.

## Human unblock (exact)

### A) Local Docker (preferred for CLI)

```bash
# one-time as a privileged user
sudo usermod -aG docker "$USER"
# then re-login OR:
newgrp docker
docker info   # must succeed
cd /path/to/Growexa
npx supabase start
npx supabase status -o env   # copy URL + anon + service_role into app .env.local
npx supabase db reset        # applies migrations
```

Never commit `.env.local` or service-role keys.

### B) Cloud Supabase (alternative to local)

1. Create a Supabase project in the Growexa org (do **not** invent project IDs here).
2. Put URL + anon key in each app `.env.local` as `NEXT_PUBLIC_SUPABASE_*`.
3. Put service role only in server env / secret store as `SUPABASE_SERVICE_ROLE_KEY`.
4. Link and push: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
5. Enable Email auth; Google OAuth when Google Cloud credentials exist (see `docs/AUTH.md`).
6. Configure SMTP / email templates for verify + password reset.

Required env vars (names only):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)

## Security posture

- Anon key may be public; service role never ships to the browser.
- RLS is force-enabled on tenant tables; anon has no policies.
- Apps refuse privileged routes when Supabase env is missing (`resolveAuthGate` fail-closed).
