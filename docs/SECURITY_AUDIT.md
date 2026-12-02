# Security Audit & Remediation (SCRUM-272)

| Field | Value |
| --- | --- |
| Audit date | 2026-12-01 |
| Scope | Authorization, tenant isolation, secrets, injection, dependencies, payment/webhook boundaries |
| Method | Code review + unit tests; **no live pentest** (Supabase E2E blocked) |

## Severity legend

| Sev | Meaning |
| --- | --- |
| Critical | Exploitable cross-tenant or secret exposure |
| High | Authz/webhook bypass or plaintext secrets likely |
| Medium | Defense-in-depth gap |
| Low | Hardening / docs |

## Findings

| ID | Sev | Finding | Status |
| --- | --- | --- | --- |
| A-01 | High | Webhook/crypto helpers duplicated; risk of divergent compare | **Fixed** — centralized in `@growexa/security` |
| A-02 | High | Rate limits lacked Retry-After / tenant+IP key composition on some paths | **Fixed** — shared limiter + ingest/webhook/contact wiring |
| A-03 | Medium | Next apps lacked CSP / frame / nosniff headers | **Fixed** — static headers + Batch O middleware CSP nonce on all apps |
| A-04 | Medium | No shared account deletion / privacy preference model | **Fixed** — package + migration `20261201220000_security_privacy_deletion.sql` |
| A-05 | Medium | Credential rotation/recovery undocumented | **Fixed** — seal/rotate + recovery notes |
| A-06 | Low | GST / licensing / employer IP pending human | **Documented blockers** — not invented |
| A-07 | High (env) | Empty Supabase keys / no Docker → RLS not live-tested | **Local mitigated** (SCRUM-8) — keys + RLS verified locally; cloud/staging still human |
| A-08 | Medium | In-process rate limiter not multi-node | **Accepted interim**; document upgrade path |
| A-09 | Low | Style-src `unsafe-inline` for Tailwind | **Accepted interim**; script nonce pipeline (Batch O) — no script unsafe-inline/eval |
| A-10 | Info | Payments/marketplace not live — attack surface gated | **OK** |

## Retest evidence

| Check | Command / method | Result |
| --- | --- | --- |
| Security package unit tests | `pnpm --filter @growexa/security test` | **Pass** — 13/13 (2026-12-01) |
| Dashboard security + CRM/IG/WA tests | `pnpm --filter @growexa/dashboard test` | **Pass** — 101/101 |
| Lint / typecheck / build | `pnpm lint && pnpm typecheck && pnpm test && pnpm build` | **Pass** (exit 0) |
| Live RLS cross-tenant | Supabase SQL as two users | **Local partial** — anon denied + policies/FORCE RLS verified; dual-user SQL drill optional |

## Release gate

- Critical/High **code** issues from this pass: remediated or accepted with mitigation.
- Critical/High **environment** (A-07): local stack unblocked; cloud/staging keys remain a release gate.

No payment settlement paths are live; webhook boundaries fail closed without Meta secrets.
