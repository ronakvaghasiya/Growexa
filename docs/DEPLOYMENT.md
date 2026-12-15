# Deployment (SCRUM-23 / T-261–T-264)

| Mode | Status |
| --- | --- |
| Local | Supported (`pnpm dev` / `pnpm build` + `start`) |
| Staging pipeline | **Scaffolded** — requires host secrets + owner approval to run |
| Production deploy | **Gated** — GitHub Environment `production` approval; no auto-deploy of secrets |
| Invented cloud credentials | **Forbidden** |

## Principles

1. Never commit `.env`, service keys, Razorpay live keys, or Supabase service role.
2. Staging must use sandbox integrations and non-production data.
3. Production release requires explicit owner approval (CI environment gate + checklist below).
4. Fail closed when keys are missing (apps already do this for Supabase / billing / Meta).

## Health checks

| App | Endpoint | Notes |
| --- | --- | --- |
| Website | `GET /api/health` | Liveness; 200 when process up |
| Dashboard | `GET /api/health` | 503 when Supabase unconfigured |
| Admin | `GET /api/health` | 503 when Supabase unconfigured |

Payloads expose only booleans / env mode — never keys.

## Staging (T-261)

Checklist (human + CI):

1. Provision staging project (host TBD — see `docs/COST_MODEL.md` proposal).
2. Load secrets from host secret store into GitHub Environment `staging` (empty placeholders only in `.env.staging.example`).
3. Apply migrations against **staging** DB only (blocked today by SCRUM-8 Docker/cloud keys).
4. Deploy website / dashboard / admin with `GROWEXA_ENV=staging`.
5. Run smoke: `SMOKE_STAGING_URL=https://<staging> pnpm smoke:staging` (or `E2E_WEBSITE_URL=… pnpm test:smoke`).

Fail-closed helper: `pnpm smoke:staging` exits **2 BLOCKED** when no staging URL is set — see `docs/STAGING_SMOKE.md`. Do not invent hosts.

CI job `deploy-staging` prints required secrets and exits 0 only when `STAGING_DEPLOY_ENABLED=true` **and** required secret names are present as repository environment secrets (values never echoed).

## Domains & SSL (T-262)

See `docs/DOMAINS.md`. TLS termination is expected at the host (Vercel/Cloudflare/etc.). Domain ownership confirmation is a human step — not automated here.

## Production release (T-263)

Gate: `.github/workflows/ci.yml` → `deploy-production` on `main` with Environment `production`.

Owner checklist before approving:

- [ ] Security audit High env blockers cleared or accepted (`docs/SECURITY_AUDIT.md`)
- [ ] Licensing gates (n8n OEM if applicable — `docs/COMPLIANCE.md`)
- [ ] Backup/restore drill evidence (`docs/BACKUP_RECOVERY.md`)
- [ ] Rollback plan documented (previous deployment + DB backup)
- [ ] No production secrets in Git
- [ ] Explicit written approval in the release PR / Environment review

Until the above are evidenced, keep `PRODUCTION_DEPLOY_ENABLED` unset — workflow stays approval-only / no-op.

## Production smoke (T-264)

```bash
E2E_WEBSITE_URL=https://<prod> pnpm test:smoke
```

Rules:

- Non-destructive routes + health only.
- No live Razorpay charges, Meta sends, or WhatsApp messages.
- Rollback criteria: health 5xx sustained, auth totally unavailable, or billing webhook failure rate spike — revert prior deployment and restore DB backup if schema changed.
