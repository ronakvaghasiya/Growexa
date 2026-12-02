# Performance baselines (SCRUM-23 / T-259)

| Route | Environment | Metric | Result | Notes |
| --- | --- | --- | --- | --- |
| `/` (website) | Local/CI Playwright | TTFB soft budget | `< 15s` gate; recorded in `e2e/test-results/perf-home.json` | Not a production SLA |
| Auth `/app` | — | — | **Not measured live** | Blocked on SCRUM-8 keys |
| Dashboard CRM | — | — | **Not measured live** | Blocked on SCRUM-8 keys |

## How to measure

```bash
pnpm --filter @growexa/website build
E2E_START_SERVERS=1 pnpm --filter @growexa/e2e exec playwright test tests/perf.spec.ts
cat e2e/test-results/perf-home.json
```

## Optimizations applied (verified bottlenecks only)

- Health routes are `force-dynamic` JSON — avoid accidental static caching of readiness.
- No speculative cache of tenant data across orgs (authorization + cache isolation preserved).
- Further route-level work deferred until staging timings exist (avoid optimizing without measurements).

## Before / after

| Change | Before | After |
| --- | --- | --- |
| Initial baseline capture | N/A | `perf-home.json` written by Playwright |