# Monitoring & alerts (SCRUM-23 / T-260)

| Signal | Implementation | Owner |
| --- | --- | --- |
| Process / route health | `/api/health` on website, dashboard, admin | Eng on-call |
| Error / APM | `@growexa/observability` external sink — **DSN gated** | Eng on-call |
| Job failures | Alert dispatch helper (redacted context) | Eng on-call |
| Uptime | External probe against `/api/health` (host TBD) | Eng on-call |

## Fail-closed rules

- No Sentry/Datadog DSN in Git. Missing DSN → `createExternalAlertSink` returns `missing_dsn` (no network).
- Alert payloads pass through `redactValue` (secrets, JWTs, emails).
- Do not ship customer PII in alert context.

## Dry-run test (verified in unit tests)

```bash
pnpm --filter @growexa/observability test
```

Covers: noop sink, missing DSN, console sink redaction.

## Enabling production alerts (human)

1. Create project in approved APM vendor.
2. Store DSN in host secret manager / GitHub Environment.
3. Wire SDK behind explicit ticket + approval (not done in this scaffold).
4. Configure uptime checks on health endpoints; page Eng on-call.

**Ownership:** Engineering on-call (interim) until founder assigns a named rotation.
