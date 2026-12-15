# Staging smoke checklist (SCRUM-285 / SCRUM-288)

Fail-closed. **Do not invent staging hosts or paste secrets into git.**

## Script

```bash
pnpm smoke:staging
```

Reads (first non-empty): `SMOKE_STAGING_URL` | `STAGING_URL` | `STAGING_BASE_URL` | `SMOKE_BASE_URL`.

| Exit | Meaning |
| --- | --- |
| `0` | Non-destructive website smoke against configured host passed |
| `1` | Host configured but one or more routes failed |
| `2` | **BLOCKED** — no staging URL in env |

Underlying probe: `scripts/smoke-check.mjs` (`/`, `/pricing`, `/contact`, `/api/health`).

## Operator checklist (before expecting exit 0)

1. Provision staging host + TLS (human) — see `docs/DEPLOYMENT.md`, `docs/DOMAINS.md`
2. Set staging secrets in host/GitHub Environment `staging` (never commit)
3. Apply migrations to **staging** Supabase project (cloud `db push` — human)
4. Deploy website/dashboard/admin with `GROWEXA_ENV=staging`
5. Export staging public URL into one of the env vars above
6. Run `pnpm smoke:staging` and record date + exit code in `docs/RELEASE_VALIDATION.md`

## Batch C evidence (2026-12-15)

| Check | Result |
| --- | --- |
| Staging URL in local/CI env | **ABSENT** |
| `pnpm smoke:staging` | Exit **2 BLOCKED** (expected) |

## Batch J re-check (2026-12-15)

| Check | Result |
| --- | --- |
| Staging URL in local/CI env | **ABSENT** |
| `pnpm smoke:staging` | Exit **2 BLOCKED** (unchanged) |
| `pnpm smoke:razorpay-sandbox` | Exit **2 BLOCKED** — keys ABSENT |
| `OPENAI_API_KEY` | **ABSENT** |

Re-run after owner provisions host secrets; do not mark SCRUM-285/288 Done without evidence. See `docs/OWNER_LAUNCH_CHECKLIST.md`.
