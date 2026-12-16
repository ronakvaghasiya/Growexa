# Revenue feasibility — conservative / base / aggressive

| Field | Value |
| --- | --- |
| Date | 2026-12-15 |
| Status | **Illustrative model only** — not a forecast, not a guarantee |
| Actual ledger | **₹0** collections / revenue (SCRUM-304) |
| Related | `COST_MODEL.md`, `VALIDATION.md`, `BUSINESS_RULES.md` |

---

## Hard constraints (evidence)

- No staging/production commercial surface.
- `billingLive=false`; Razorpay sandbox smoke **BLOCKED** (keys absent).
- Meta live send **BLOCKED**.
- Marketplace/campaigns commercial flags **off**.
- Local DB orgs are **seed/fixture labeled** (`Local Dev Agency`, `Batch K/I/M/L Client…`) — **0 commercial customers**.
- Influish already occupies low-price creator Auto-DM (₹499/mo / ₹999/yr) — Growexa should not assume easy share theft.

**Target ₹1–5L/mo** (owner mandate) = pursuit goal. Model separates gross collections, costs, margin, net. **No scenario promises attainment.**

---

## Shared assumptions (explicit)

| ID | Assumption | Class |
| --- | --- | --- |
| A1 | FX ₹84/USD for infra line items | Illustrative |
| A2 | Founder+CA approve list prices before any SaaS charge | Gate |
| A3 | People/contractor opex **not fully modeled** (pending founder) | Incomplete |
| A4 | GST rates/filings pending B-GST-1 — treat GST as TBD, not profit | Gate |
| A5 | Marketplace GMV ≠ revenue; take-rate unvalidated | Policy |
| A6 | Months 1–3 of “aggressive” still require Meta **or** strong agency sales — mutually exclusive dependencies |
| A7 | Pilot close rates are hypotheses, not measured | Hypothesis |
| A8 | Influish pricing used only as market context, not Growexa price | Context |

---

## Scenario definitions

### Conservative (survival / learning)

| Driver | Value |
| --- | --- |
| Paying customers | 0–2 agency pilots |
| Product modules charged | CRM/agency services retainers only |
| Meta / marketplace live | **Off** |
| Monthly gross fee collections | ₹25k–₹75k |
| SaaS MRR | ₹0 |
| Marketplace take | ₹0 |
| Infra+AI (approx) | ₹5k–₹12k |
| Gateway fees | ~2% of collections + GST on fee |
| Net before people/tax | Thin / possibly negative after founder time |

**Feasibility:** Compatible with current code (local demo → private staging once hosted). Does **not** require Auto-DM parity.

### Base (path toward ₹1L band)

| Driver | Value |
| --- | --- |
| Paying customers | 3–8 agency/SMB retainers **or** mix of 1–2 retainers + early SaaS |
| Staging live + Razorpay test→live after price lock | Required |
| Meta | Optional; CRM-led |
| Monthly gross fee collections | ₹1.0L–₹2.5L |
| SaaS MRR | ₹0–₹40k (if priced) |
| Marketplace take | ₹0 (flags off) or tiny if soft-launched |
| Infra+AI | ₹8k–₹25k |
| Residual before people/tax | ~₹0.7L–₹2.2L **if** close rates hold |

**Feasibility:** Requires clearing staging, billing keys, price lock, SMTP, and real sales motion (SCRUM-299…304). **Not evidenced today.**

### Aggressive (₹5L pursuit — stretch)

| Driver | Value |
| --- | --- |
| Paying customers | 15–40+ seats / retainers **and/or** marketplace GMV with take-rate |
| Meta Auto-DM live + marketplace live | Assumed approved |
| Monthly gross fee collections | ₹4L–₹8L (includes services + SaaS) |
| Marketplace platform revenue | Separate line; GMV must be much larger |
| WA/Meta pass-through | Client-billed or margin killer |
| Infra+AI+messaging | ₹30k–₹1L+ |
| Residual before people/tax | Can hit ₹1–5L **only if** sales + approvals + ops all work |

**Feasibility:** **Speculative.** Depends on simultaneous Meta approval, liquidity, and sales capacity Growexa does not have evidenced. Influish already markets at scale — share capture not guaranteed.

---

## Sensitivity (base infra ~₹10k; ignore people)

| Monthly fee collections | Gateway ~2% | Residual before people/tax |
| --- | --- | --- |
| ₹25,000 | ₹500 | ~₹14.5k |
| ₹1,00,000 | ₹2,000 | ~₹88k |
| ₹3,00,000 | ₹6,000 | ~₹2.84L |
| ₹5,00,000 | ₹10,000 | ~₹4.8L |

Adding even 1 FTE equivalent opex can erase conservative/base residuals — **founder must insert payroll**.

---

## Competitive pricing note

Influish Pro Yearly **₹999** sets a consumer ceiling for Auto-DM-only ARPU. Growexa agency retainers can sit above that without colliding — **if** value is CRM/ops, not “cheaper Auto-DM.”

---

## Bottom line

| Question | Answer |
| --- | --- |
| Is ₹1–5L/mo possible in principle? | **Yes as a model outcome** under base/aggressive assumptions |
| Is it likely from today’s product state? | **No** — commercial surface offline, ₹0 ledger |
| Should finance treat any scenario as committed revenue? | **No** |
