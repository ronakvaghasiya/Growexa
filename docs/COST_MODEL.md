# Growexa Cost Model & Provisional P&L

| Field | Value |
| --- | --- |
| Research date | 2026-12-01 |
| Tickets | SCRUM-28 (infra/API costs), SCRUM-34 (revenue & profit model) |
| Epic | SCRUM-5 |
| Status | **Provisional** — public list prices + formulas only; **CA review required** for P&L claims |
| Related docs | `PRD.md`, `BUSINESS_RULES.md`, `COMPLIANCE.md`, `VALIDATION.md` |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **List price** | Published vendor rate with URL |
| **Scenario assumption** | Usage volume for low/base/high — not measured production |
| **Pending quote** | No public figure; do not invent |
| **Provisional P&L** | Illustrative only — not a forecast |
| **CA review required** | Mandatory before investor/customer financial claims |

---

## Part A — Infrastructure & API expenses (SCRUM-28)

### A.1 Stack assumptions (proposed)

| Layer | Candidate | Rationale |
| --- | --- | --- |
| Web/app hosting | Vercel Pro | Public Next-friendly hosting |
| DB | Neon Launch (Postgres) | Usage-based Postgres |
| Optional workers / n8n host | Railway Pro | Container compute for always-on workers |
| LLM | OpenAI API | Public token pricing |
| Messaging | Meta WhatsApp Cloud API | When enabled post-compliance |
| Payments | Razorpay (India) | Public domestic fee card |

**Assumption:** MVP pilot runs lean: Vercel + Neon Free/Launch; Railway only if n8n/workers needed. Messaging costs are **zero in CRM-only MVP** until Meta features ship.

### A.2 Public list prices (verified sources)

| Vendor | Meter | List price | Source |
| --- | --- | --- | --- |
| Vercel Pro | Platform fee / deploying seat | **$20/mo** incl. **$20** usage credit | https://vercel.com/pricing ; https://vercel.com/docs/plans/pro-plan |
| Railway Pro | Subscription | **$20/mo** (counts toward usage) | https://docs.railway.com/pricing |
| Railway | CPU / RAM / egress / volume | **$20**/vCPU-mo, **$10**/GB RAM-mo, **$0.05**/GB egress, **$0.15**/GB-mo volume | https://docs.railway.com/pricing |
| Neon Launch | Compute / storage | **$0.106**/CU-hour; **$0.35**/GB-mo storage; no monthly minimum | https://neon.com/docs/introduction/plans |
| OpenAI | gpt-4o-mini (example cheap path) | **$0.15** / 1M input; **$0.60** / 1M output | https://platform.openai.com/docs/pricing |
| OpenAI | gpt-6.2-sol (example flagship path) | **$2.00** / 1M input; **$10.00** / 1M output (short context) | https://platform.openai.com/docs/pricing |
| Meta WA India | Marketing / utility / service per delivered msg | **$0.0118** / **$0.0014** / **$0.0014** (service: first 1,000/phone/mo often free per Meta docs) | https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing ; rate card CSV https://cdn.sanity.io/files/g0uabhxk/production/dbae434c5588e0cce4a62856111adb90412cb9b1.csv |
| Razorpay India | Domestic platform fee | **2%** per successful txn + **18% GST on fee** | https://razorpay.com/pricing/ |
| n8n Cloud / OEM | Commercial embed | **Pending quote** (contact sales@n8n.io / license@n8n.io) | https://docs.n8n.io/n8n-community-license/community-license/license-faq ; https://n8n.io/oem/ |

FX **Assumption** for INR views: **₹84 / USD** (illustrative only — update before any real budget). Marked **Assumption**, not a contracted rate.

### A.3 Formulas

```text
Hosting_mo ≈ Vercel_seat_fees + max(0, Vercel_usage − credit) + Railway_sub_or_usage + Neon_compute + Neon_storage

AI_mo = Σ (input_tokens_M × input_price + output_tokens_M × output_price)

WA_mo = Σ (delivered_msgs_by_category_market × list_rate) − free_tier_adjustments

Payments_fee = Gross_collections × 0.02
Payments_GST_on_fee = Payments_fee × 0.18   # GST on Razorpay fee, not on GMV

Variable_COGS_mo = AI_mo + WA_mo + Payments_fee(+GST) + other_pass_through

Infra_mo = Hosting_mo + fixed_SaaS_tools
```

### A.4 Usage scenarios (assumptions — not production metrics)

| Driver | Low | Base | High |
| --- | --- | --- | --- |
| Active pilot tenants | 1 | 3 | 10 |
| Vercel Pro seats | 1 | 1 | 2 |
| Neon CU-hours / mo | 20 | 100 | 500 |
| Neon storage GB | 1 | 5 | 20 |
| Railway always-on (0.5 vCPU, 1 GB) | 0 | 1 instance | 2 instances |
| LLM tokens (combined in+out, M) | 0.5 | 5 | 50 |
| LLM path | gpt-4o-mini | mix mini + sol | heavier sol |
| WA delivered msgs (India, future) | 0 | 0 (MVP CRM) | 20k marketing + 10k service |
| Gross collections processed (INR) | 50,000 | 2,00,000 | 10,00,000 |

### A.5 Scenario cost estimates (USD then INR) — **illustrative**

**Hosting (approx.)**

| Component | Low | Base | High | Notes |
| --- | --- | --- | --- | --- |
| Vercel | $20 | $20–40 | $40+ | Credit may cover light usage |
| Neon | ~$2–5 | ~$15–25 | ~$80+ | `0.106×CU-h + 0.35×GB` |
| Railway | $0 | ~$20–35 | ~$60+ | Sub + resources |
| **Hosting subtotal** | **~$22–25** | **~$55–100** | **~$180–250** | Order of magnitude |

**AI (approx.)** using mini for low; blended for base/high:

| Scenario | Rough AI_mo |
| --- | --- |
| Low | <$1 |
| Base | $5–30 |
| High | $100–400+ depending on model mix |

**WhatsApp (future high only, India list):**  
`20,000 × 0.0118 + max(0, 10,000 − 1,000) × 0.0014 ≈ $236 + $12.6 ≈ $249/mo` — **pass-through candidate**, not Growexa margin.

**Payments:** `Gross × 2%` (+ GST on fee). Base ₹2,00,000 → fee ₹4,000 + GST on fee ₹720.

**Pending quote:** n8n Enterprise/OEM if SaaS exposes workflow building — do **not** insert a fake dollar amount.

---

## Part B — Revenue, collections & provisional P&L (SCRUM-34)

### B.1 Definitions (keep separate)

| Term | Definition |
| --- | --- |
| **Collections (cash in)** | Money received in bank/Razorpay in the period |
| **Revenue (accrual)** | Earned fees for services/SaaS — **provisional accounting policy pending CA** |
| **Marketplace GMV** | Gross merchandise value — **not revenue**; future |
| **Pass-through** | Client-reimbursed API/WA costs — **not contribution profit** |
| **GST collected** | Tax liability component — **not profit** |
| **Net profit (provisional)** | Revenue − COGS − opex − tax estimate — **CA review required** |

### B.2 Provisional monthly P&L skeleton (agency-first MVP)

All revenue numbers are **placeholders** from `BUSINESS_RULES.md` bands — **unvalidated**.

| Line | Low | Base | High | Notes |
| --- | --- | --- | --- | --- |
| Agency pilot / project collections | ₹25,000 | ₹1,00,000 | ₹3,00,000 | Cash may be lumpy |
| Retainer collections | ₹0 | ₹30,000 | ₹1,50,000 | |
| SaaS subscriptions | ₹0 | ₹0 | ₹50,000 | Likely ₹0 in early MVP |
| Marketplace GMV | ₹0 | ₹0 | ₹0 | Future — show separately if ever live |
| (−) GST on supplies (estimate) | Pending CA | Pending CA | Pending CA | **Do not invent rate** |
| **Net fee collections (ex-GST guess)** | TBD | TBD | TBD | Blocked on CA |
| (−) Payment gateway fees | per §A | | | |
| (−) Pass-through API | ₹0 MVP | ₹0 | Client-billed | |
| (−) Infra + AI (₹ @84/USD) | ~₹2,000 | ~₹6,000–10,000 | ~₹20,000+ | |
| (−) People / contractor opex | **Pending founder** | | | Not modeled from public data |
| **Provisional contribution** | Unknown | Unknown | Unknown | Incomplete without opex + tax |

**Monthly net profit target:** **Pending founder approval** (e.g., break-even vs ₹X). Document records the need; does **not** invent a target.

### B.3 Sensitivity table (provisional)

Holding infra at **base**, vary agency collections:

| Agency fee collections / mo | Infra+AI (approx INR) | Gateway 2% | Residual before people/tax |
| --- | --- | --- | --- |
| ₹25,000 | ~₹7,000 | ₹500 | ~₹17,500 |
| ₹1,00,000 | ~₹7,000 | ₹2,000 | ~₹91,000 |
| ₹3,00,000 | ~₹7,000 | ₹6,000 | ~₹2,87,000 |

**Caveats:** Ignores GST, salaries, refunds, failed pilots, n8n commercial fees, Meta costs. **Not a forecast.**

Sensitivity on **WA pass-through** (future): if Growexa absorbs WA instead of billing clients, High scenario ~$249/mo (~₹21k) destroys thin SaaS margins — reinforces separate line-item rule in `BUSINESS_RULES.md`.

### B.4 Marketplace pass-through (future)

```text
GMV_cash_in ≠ Revenue
Platform_revenue = take_rate × eligible_GMV   # take_rate unvalidated
Creator_payout = GMV − platform_revenue − other_fees
```

Report GMV and platform revenue on **separate** lines.

---

## Assumptions

1. ₹84/USD illustrative FX.
2. MVP months may have ₹0 WA and ₹0 SaaS.
3. People costs dominate real burn — **not estimated here** (no payroll data).
4. Vendor list prices can change; re-check URLs before budgeting.

---

## Pending founder approval

1. Confirm hosting vendor choices (Vercel/Neon/Railway vs alternatives).
2. Set monthly profit / break-even target after people costs.
3. Approve pass-through vs absorb policy for WA/AI.
4. Engage CA for GST and accrual policy.

---

## Blockers

| ID | Blocker | Required human action |
| --- | --- | --- |
| B-COST-1 | No vendor quotes for n8n commercial/OEM | Contact license@n8n.io / sales@n8n.io |
| B-COST-2 | People/opex unknown | Founder supplies budget |
| B-COST-3 | GST/P&L accounting | **CA review required** |
| B-COST-4 | Revenue unvalidated | Complete `VALIDATION.md` pilots |
| B-COST-5 | FX and list prices stale risk | Re-fetch before board/investor use |

---

## Flag: CA review required

**Any external use of Part B figures (pitch deck, investor update, customer ROI claim) requires Chartered Accountant review.** Until then, treat as internal scenario math only.

---

## Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial cost model + provisional P&L for SCRUM-28 + SCRUM-34 |
