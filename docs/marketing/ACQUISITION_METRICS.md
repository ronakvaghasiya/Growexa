# Monthly Profit & Acquisition Metrics (SCRUM-304 / T-280)

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Status | Ledger template — **no collected revenue yet** |
| Target | Track ₹1,00,000 net **as a goal** — do not guarantee or claim achievement |
| Dependencies | SCRUM-300 pilots; SCRUM-260 revenue analytics (still To Do) |

## Integrity

Separate:

1. **Collected revenue** (Growexa fees cleared)  
2. **Pass-through funds** (API/messaging billed at cost)  
3. **Actual expenses** (infra, tools, contractor, ads if any)  
4. **Tax reserve** (GST/income tax — CA-guided %)

Never mix marketplace GMV placeholders into agency MRR.

---

## Monthly review sheet (copy privately)

| Line | Amount (INR) | Source |
| --- | --- | --- |
| Pilot / agency fees collected | | Bank / Razorpay |
| Retainer collected | | |
| SaaS collected | | |
| Pass-through collected | | Separate |
| Pass-through paid to vendors | | |
| Hosting / SaaS tools | | Invoices |
| Ads / acquisition spend | | **0 unless real** |
| Contractor / ops | | |
| Tax reserve accrual | | CA % |
| **Net (fees − expenses − tax reserve; exclude pass-through)** | | |
| Progress vs ₹1,00,000 net target | | Target only |

## Acquisition funnel KPIs (actuals only)

| Metric | Definition | This month |
| --- | --- | --- |
| Inbound enquiries | `/contact` + tracked forms | 0 logged in git |
| Discovery calls | Consented notes | 0 |
| Proposals sent | After legal gate | 0 |
| Pilots signed | Advance verified | 0 |
| CAC | Spend / signed pilots | N/A (no spend claimed) |

Product-side counters (Batch 7): admin `/admin/commercial` reads `profiles` / onboarded / orgs / paid invoices — **₹0** until real money; agency/P&L lines **Unavailable**. Funnel events: `auth.signup`, `onboarding.completed`, `billing.subscription_intent` (no fake counts).

## Reconciliation

- [ ] Bank/Razorpay exports match fee lines  
- [ ] Pass-through nets ≈ 0 (± timing)  
- [ ] No invented ad ROAS  

## Evidence

| Month | Net | Notes |
| --- | --- | --- |
| 2026-12 | **₹0 recorded** | Template only |

**Blockers:** B-MKT-300 (no pilots); SCRUM-260 revenue analytics still open; CA for tax reserve %.
