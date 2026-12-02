# Testing (SCRUM-23 / T-249–T-258)

| Item | Value |
| --- | --- |
| Runner | Node.js built-in `node:test` via `tsx --test` |
| Root command | `pnpm test` (Turbo → each package/app) |
| E2E | Playwright in `e2e/` (`pnpm test:e2e`) |
| Integration | `tests/integration` (`@growexa/integration-tests`) |
| Live providers | **Forbidden** in default CI — mocks/fixtures only |

## Unit framework (T-249)

- Shared pattern: `import test from "node:test"` + `node:assert/strict`.
- Coverage focus: validation (`@growexa/security`), money arithmetic (`@growexa/billing/money`), analytics ingest/gates (`@growexa/analytics`), permissions/tenant (`@growexa/auth`).
- Fixtures are deterministic (fixed UUIDs / clocks). Failures fail CI via `pnpm test`.
- Verification: `pnpm test` from repo root after `pnpm install`.

## Integration contracts (T-250)

- Package: `tests/integration`.
- Covers tenant denial, transactional rollback simulation, billing webhook signature contracts, health readiness.
- No production credentials; asserts empty `RAZORPAY_KEY_SECRET` / `SUPABASE_SERVICE_ROLE_KEY` in the test process.

## Playwright E2E (T-251)

```bash
pnpm --filter @growexa/e2e exec playwright install chromium
# After apps are built:
E2E_START_SERVERS=1 pnpm test:e2e
# Or against already-running servers:
E2E_WEBSITE_URL=http://127.0.0.1:3000 pnpm test:e2e
```

- Deterministic accounts: set `E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD` in secret store only; never commit.
- Live auth/dashboard/admin browser flows stay skipped until `E2E_SUPABASE_READY=1` (local Supabase + `.env.local` ready; flag opt-in).
- Traces on retry; payloads must not include secrets (health assertions + redact helpers).

## Surface coverage map

| Ticket | Primary evidence |
| --- | --- |
| T-252 website | `apps/website/scripts/audit-public-site.mjs` + `e2e/tests/website.spec.ts` |
| T-253 auth | `@growexa/auth` unit tests + `e2e/tests/auth.spec.ts` (live skip) |
| T-254 dashboards | `apps/dashboard` nav/feature tests + e2e skip without keys |
| T-255 admin | `apps/admin` session/nav + MFA unit tests + e2e |
| T-256 automation | CRM/IG/WA unit tests (mocked) + e2e skip |
| T-257 payments | `@growexa/billing` unit/integration — no live charges |
| T-258 a11y/mobile | audit script + `e2e/tests/a11y.spec.ts` |

## CI

Quality job runs `pnpm test` (unit + integration + website audit).  
E2E job builds website, starts it, runs Playwright Chromium against public routes.
