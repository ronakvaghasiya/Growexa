# PRODUCTION_READINESS_AUDIT

| Field | Value |
| --- | --- |
| Audit date | 2026-12-15 (Final market readiness re-check) |
| HEAD | Batch K **`4148aef`** on `main` (was uncommitted at earlier Batch K draft) |
| Companion | `FINAL_MARKET_READINESS_AUDIT.md`, `PRODUCT_GAP_AUDIT.md`, `RELEASE_VALIDATION.md`, `OWNER_LAUNCH_CHECKLIST.md`, `DEPLOYMENT.md`, `DISASTER_RECOVERY.md` |
| Rule | **Not production-ready** until verified ACs + approvals + no critical launch blockers. |

Maintained per **SCRUM-56** final-product release gate: ticket/criterion → paths → test evidence → environment → status → blocker.

---

## Verdict

| Environment | Ready? | Verified completion |
| --- | --- | --- |
| Local (Docker Supabase) | **Operational** for A–K surfaces (catalog wiring, local writes, native workflow, sim inbox, CSV fixture) | **~62%** local / **~0%** prod — reconfirmed 2026-12-15 |
| Staging | **Not deployed** | `externally_blocked` — `pnpm smoke:staging` exit 2 BLOCKED (no URL) — re-run this audit |
| Production | **Not deployed** | `externally_blocked` — DNS/SSL/approvals/secrets |

**Explicit:** Growexa is **NOT production-ready** until staging+prod smoke, provider approvals for any claimed-live module, founder brand/price locks, backup drill evidence, and critical security/compliance human gates clear.

**GO/NO-GO (prod-facing):** private staging **NO-GO** · controlled beta **NO-GO** · full commercial launch **NO-GO**. Local demo **GO** with seed honesty — see `FINAL_MARKET_READINESS_AUDIT.md`.

---

## Criterion matrix

| Criterion | Ticket(s) | Paths / evidence | Env | Status | Blocker |
| --- | --- | --- | --- | --- | --- |
| Monorepo builds (3 apps) | SCRUM-47…57, 283 | `pnpm build` sequential; Batch 8 pass | local | `locally_verified` | — |
| CI quality gate | SCRUM-57 | `.github/workflows/ci.yml` lint/typecheck/test/build + website e2e; paths in `RELEASE_VALIDATION.md` Batch B | CI | `implemented` | Confirm green on `main` pushes |
| Staging deploy | SCRUM-285 | CI `deploy-staging` fail-closed; `docs/STAGING_SMOKE.md` + `pnpm smoke:staging` | staging | `externally_blocked` | Host URL + secrets |
| Domains & SSL | SCRUM-286 | `docs/DOMAINS.md` | prod | `externally_blocked` | Owner DNS + TLS host |
| Production deploy | SCRUM-287 | CI `deploy-production` Environment approval | prod | `externally_blocked` | `PRODUCTION_DEPLOY_ENABLED` + written approval |
| Production smoke | SCRUM-288 | `pnpm test:smoke` / staging helper `pnpm smoke:staging` | prod | `externally_blocked` | Prod URL |
| Local release validation | Batch 8 + B | `docs/RELEASE_VALIDATION.md` — 0 fails; CI/DR checklist | local | `locally_verified` | — |
| Health endpoints | — | `/api/health` website/dashboard/admin | local | `locally_verified` | Staging/prod URLs |
| Monitoring & alerts | SCRUM-284 | `packages/observability`, `docs/MONITORING.md` | — | `partial` | Hosted APM/alerting wiring |
| Backups & DR | SCRUM-266 | `docs/DISASTER_RECOVERY.md`, `BACKUP_RECOVERY.md`, `pnpm dr:local` | local | `locally_verified` (schema) · cloud `externally_blocked` | B-BACKUP-1 cloud scratch |
| Rollback plan | SCRUM-287 | Documented in DEPLOYMENT | — | `docs-complete` | Untested on real host |
| CSP / security headers | SCRUM-265 | Batch O nonces; Batch 8 `next start` probe | local | `locally_verified` | Prod CSP probe after domain |
| Secrets hygiene | SCRUM-263 | No secrets in git; env examples | all | `implemented` | Human secret store |
| RLS / tenant isolation | SCRUM-73 | `tests/integration` | local | `locally_verified` | Staging continuous |
| Admin MFA AAL2 | SCRUM-72 | `/mfa` enroll + login redirect | local | `locally_verified` | Lasting operator authenticator |
| Rate limit / validation / webhooks | SCRUM-261…264 | `packages/security` | local | `partial` | Prod load evidence |
| Privacy / deletion | SCRUM-267…268 | migrations + flows | local | `partial` | Prod verification |
| GST / marketplace compliance | SCRUM-269 | `docs/GST_COMPLIANCE.md` | — | `externally_blocked` | B-GST-1 CA |
| Employer IP | SCRUM-271 | `docs/EMPLOYER_IP.md` | — | `externally_blocked` | B-IP-1 |
| n8n commercial rights | SCRUM-58 | `docs/N8N_SANDBOX.md`, `COMPLIANCE.md` | — | `externally_blocked` | B-N8N-1 |
| Meta live messaging | SCRUM-164…189 | fail-closed gates; `PROVIDER_APPROVALS.md` | — | `externally_blocked` | App Review + creds |
| Razorpay live / sandbox | SCRUM-190…203 | `billingLive=false`; sandbox checklist | — | `externally_blocked` | Keys + price lock |
| Marketplace / campaigns live | SCRUM-204…240 | flags false | — | `externally_blocked` | Founder + compliance |
| Gujarat directory | SCRUM-227 | import gated | — | `externally_blocked` | Authorized source |
| Support tickets | SCRUM-129 | migration `20261215180000`, Help + `/admin/support`; `supportTicketsLive=true` | local | `locally_verified` (Batch A/C) | Cloud push |
| Notifications | SCRUM-102 | `app_notifications` + mark-read | local | `locally_verified` (Batch A) | Cloud push |
| Verification / moderation queues | SCRUM-107+ | `20261215190000` RPCs; `/admin/verification` + `/admin/moderation` | local | `locally_verified` (Batch C) | Cloud push; not marketplaceLive |
| CMS draft/publish | SCRUM-130 | `20261215200000`; `/admin/cms`; public published-only blog | local | `locally_verified` (Batch D) | Cloud push; editorial |
| Coupons catalog | SCRUM-118 | `billing_coupons` + redeem RPC; `/admin/coupons`; `couponsLive` | local | `locally_verified` (Batch D) | Checkout needs billingLive |
| Expenses ledger | SCRUM-126 | `platform_expenses`; `/admin/expenses`; `expensesLive` | local | `locally_verified` (Batch D) | Cloud push |
| P&L dashboard | SCRUM-127 | `/admin/finance`; `pnlLive`; invoices + expenses | local | `locally_verified` (Batch E) | `financeLive` / CA close |
| Tax planning | SCRUM-128 | `/admin/tax` + CSV export; `taxPlanningLive` | local | `locally_verified` (Batch E planning) | B-GST-1 filings |
| AI credits | SCRUM-124 | `/admin/ai-credits`; manual grant RPC; `aiCreditsLive` | local | `locally_verified` (Batch F) | Razorpay top-ups |
| API usage | SCRUM-123 | `/admin/api-usage`; `apiUsageLive` | local | `locally_verified` (Batch F) | Provider metering |
| Automation logs | SCRUM-125 | `/admin/automation`; `automationLogsLive` | local | `locally_verified` (Batch F) | B-N8N-1 workflows |
| Refunds reads | SCRUM-121 | `/admin/refunds`; `refundsReadLive` | local | `locally_verified` (Batch F reads) | `paymentsProvider` |
| Plans / pricing / subs reads | SCRUM-115/116 | `/admin/plans` `/admin/pricing` `/admin/billing`; `billingCatalogLive` | local | `locally_verified` (Batch G) | `billingLive` charges |
| Transactions reads | SCRUM-120 | `/admin/transactions`; `transactionsReadLive` | local | `locally_verified` (Batch G) | `paymentsProvider` |
| Commissions reads | SCRUM-117 | `/admin/commissions`; `commissionsReadLive` | local | `locally_verified` (Batch H) | marketplaceLive writes |
| Payouts reads | SCRUM-122 | `/admin/payouts`; `payoutsReadLive`; estimated notes | local | `locally_verified` (Batch H) | `paymentsProvider` Razorpay |
| Creators / marketplace reads+local writes | SCRUM-204… | repos + discovery + `localCatalogWrites` profile persist (Batch K); commercial live still off | local | `locally_verified` (reads/local writes) | `marketplaceLive` commercial |
| Campaigns reads+drafts | SCRUM-230… | org list + draft insert (Batch K); publish/settle gated | local | `locally_verified` (list/draft) | `campaignsLive` publish |
| Regional media + CSV fixture | SCRUM-220…227 | directory repo + `/admin/media/import` fixture path (Batch K) | local | `locally_verified` (fixture) · prod CSV `externally_blocked` | Authorized Gujarat source |
| Native workflow + sim inbox | SCRUM-164…189 | `/app/automation/builder` + `/inbox`; n8n OEM still Unavailable | local | `locally_verified` (sim) | Meta live send; B-N8N-1 |
| Owner launch runbook | SCRUM-32/56 | `docs/OWNER_LAUNCH_CHECKLIST.md` — every local→prod gate | — | `docs-complete` | Owner clears gates for Batch K+ |
| Razorpay sandbox smoke | SCRUM-191 | `pnpm smoke:razorpay-sandbox` | local | `externally_blocked` | Test keys absent (exit 2) |
| Adoption / Help | SCRUM-10 mandate | `@growexa/adoption`, E2E | local | `locally_verified` | — |
| Performance | SCRUM-283 | docs + local builds | local | `partial` | Prod RUM/Lighthouse |
| Paid pilot / revenue | SCRUM-300…304 | ₹0 ledger | — | `externally_blocked` | Sales |

---

## Infrastructure checklist

| Area | Status | Notes |
| --- | --- | --- |
| Local Supabase (`sg docker` / `npx supabase`) | Available | `pnpm seed:local`; migrations through `20261215200000`; `pnpm dr:local` |
| Cloud Supabase link/push | Blocked | Human |
| DNS / custom domains | Blocked | `docs/DOMAINS.md` |
| SSL/TLS | Blocked | Host termination expected |
| Staging environment | Scaffold CI only | No invented deploy |
| Production environment | Scaffold CI only | Approval gate |
| Monitoring / on-call | Docs only | No live alert channel evidenced |
| Backups | Local schema drill pass | Cloud B-BACKUP-1 still open; dumps gitignored |
| CDN / edge | Not configured | Host TBD |
| Log aggregation | Partial (observability pkg) | No hosted sink evidenced |

---

## Security launch blockers (critical/high)

| ID | Severity | Item | Mitigation |
| --- | --- | --- | --- |
| S1 | Critical (if claiming live) | Live Meta/Razorpay without approvals | Keep fail-closed — **do not flip** |
| S2 | High | No **cloud/prod** backup drill | Local `pnpm dr:local` pass; still run B-BACKUP-1 cloud before prod data |
| S3 | High | No staging auth’d E2E | Provision staging + smoke |
| S4 | Medium | Style CSP still allows `unsafe-inline` styles | Track; script nonce OK |
| S5 | Medium | Google OAuth cloud client | Local provider wired; register/login CTA; cloud still owner-gated |
| S6 | Process | Board Done overclaims (support, notifications, Gujarat) | Fix code or reopen honesty in comments |

No unresolved **critical code** vulnerability claimed from this pass; **process/infra** blockers prevent production declaration.

---

## Performance

| Check | Status |
| --- | --- |
| Local prod builds | Pass (Batch 8) |
| Website a11y/smoke Playwright | Pass local |
| Load / soak on staging | Not run |
| Core Web Vitals on real domain | Blocked |

---

## Rollback

Documented conceptually in `DEPLOYMENT.md` (prior deployment + DB backup). **Unverified** on a real host — treat as docs-only until drill.

---

## Owner actions required (ordered)

1. Approve Volt Lattice (or invoke Harbor Forge kill-switch) + visual homepage sign-off  
2. Provision staging host + Supabase project; set GitHub Environment secrets  
3. Run cloud `db push` (incl. adoption + Batch A–I migrations)  
4. Razorpay **test** keys → sandbox smoke (still no live flag)  
5. Founder + CA price lock before any live charges  
6. Meta App Review evidence before live send  
7. B-BACKUP-1 **cloud** scratch restore (local schema drill done), B-GST-1, B-IP-1, B-N8N-1  
8. Authorized Gujarat dataset or keep import blocked  
9. Paid pilot acquisition (Sprint 17 interim) — no fabricated metrics  

---

## Sources

- Jira SCRUM-32, SCRUM-56, SCRUM-266, SCRUM-271, SCRUM-285…288, SCRUM-299…304  
- `docs/RELEASE_VALIDATION.md`, `DEPLOYMENT.md`, `BACKUP_RECOVERY.md`, `PROVIDER_APPROVALS.md`, `SECURITY_AUDIT.md`  
- `.github/workflows/ci.yml`
