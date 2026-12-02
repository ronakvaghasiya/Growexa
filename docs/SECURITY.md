# Growexa Security Controls (SCRUM-22)

| Field | Value |
| --- | --- |
| Date | 2026-12-01 |
| Package | `@growexa/security` |
| Status | Implemented in-repo; local Supabase verified (SCRUM-8); live browser E2E opt-in via `E2E_SUPABASE_READY` |

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Verified (tests)** | Covered by package/app unit tests run in CI/local |
| **Repo fact** | Inspectable configuration |
| **Pending live** | Requires human keys / Docker / external approval |

---

## 1. Rate limiting (SCRUM-261)

- Shared fixed-window limiter: `@growexa/security/rate-limit`
- Keys include `scope` + `organizationId` + `credentialId` + `ip` via `rateLimitKey` (tenant isolation)
- 429 + `Retry-After` + `X-RateLimit-*` via `rateLimitedJsonResponse` / `rateLimitHeaders`
- Wired: lead ingest, IG/WA webhooks, website contact
- **Verified (tests):** `packages/security/src/rate-limit.test.ts`, CRM rate-limit tests
- Limitation: in-process only (single Node). Multi-instance needs Redis/edge later — documented, not invented.

## 2. Input validation (SCRUM-262)

- Shared Zod helpers: `parseWithSchema`, `parseJsonBody`, size caps, safe error messages
- Lead ingest + contact reject oversized / malformed payloads
- **Verified (tests):** `packages/security/src/validate.test.ts`

## 3. Credential storage (SCRUM-263)

- AES-256-GCM seal/open/rotate: `@growexa/security/credentials` + `crypto`
- IG/WA token modules re-export shared crypto
- Redaction via `redactSecrets` / `credentialAuditView`
- Recovery notes exported as `CREDENTIAL_RECOVERY_NOTES`
- **Verified (tests):** `credentials.test.ts`
- **Pending live:** real `*_TOKEN_ENCRYPTION_KEY` values (human) — never invent

## 4. Webhook signatures (SCRUM-264)

- Central HMAC-SHA256 + Meta `X-Hub-Signature-256` + replay decision: `@growexa/security/webhooks`
- IG/WA/CRM ingest call shared verify path; constant-time hex compare
- **Verified (tests):** `webhooks.test.ts`, existing IG/WA/CRM webhook tests

## 5. Security headers & CSP (SCRUM-265 / Batch O)

- `next.config.ts` applies non-CSP headers via `nextSecurityHeaderEntries({ omitCsp: true })`
- **CSP nonce pipeline:** middleware generates per-request nonce → `x-nonce` + request/response `Content-Security-Policy` with `script-src 'self' 'nonce-…' 'strict-dynamic'` (no script `unsafe-inline` / `unsafe-eval`)
- Root layouts call `headers()` so Next injects the nonce into App Router flight/framework scripts; dashboard theme boot + website analytics pass `nonce` explicitly
- Styles still allow `unsafe-inline` (Tailwind/Next until style-nonce pipeline)
- `frame-ancestors 'none'` (dashboard/admin); website `SAMEORIGIN`
- E2E: prefer nonce-compatible runs; `E2E_STRIP_CSP=1` is a debug-only Playwright fallback
- **Pending live:** production header probe after deploy

## 6. RLS / tenant isolation

- Migrations enable `FORCE ROW LEVEL SECURITY` on tenant tables
- New: `account_deletion_requests`, `privacy_preferences` (SCRUM-267/268)
- **Local verified:** migrations + FORCE RLS applied via `npx supabase start` (2026-12-02)
- **Pending cloud:** optional `supabase link` + `db push` for staging/prod projects

## 7. Verification commands (actual)

```bash
pnpm --filter @growexa/security test
pnpm --filter @growexa/dashboard test
pnpm --filter @growexa/website test
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Record outcomes in the SCRUM-22 ticket comments — do not claim green without running.
