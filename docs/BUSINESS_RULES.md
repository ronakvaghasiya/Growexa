# Growexa Business Rules — Subscription & Commission Pricing

| Field | Value |
| --- | --- |
| Research date | 2026-12-01 |
| Ticket | SCRUM-27 |
| Epic | SCRUM-5 |
| Status | **All pricing UNVALIDATED** — draft for experiments only |
| Related docs | `PRD.md`, `COST_MODEL.md`, `VALIDATION.md`, `COMPLIANCE.md` |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Unvalidated proposal** | Internal draft number — **not** a published Growexa price |
| **Assumption** | Modeling convenience |
| **Pending founder approval** | Required before website/FAQ/ToS publish |
| **Pending CA review** | Tax/GST treatment must be confirmed by a Chartered Accountant |

**Hard rule:** Do not treat any figure in this document as approved list price, customer quote, or financial forecast.

---

## 1. Pricing architecture (proposed)

Aligns with `PRD.md` dual revenue:

| Stream | Timing | Meter | Doc treatment |
| --- | --- | --- | --- |
| Agency services | **MVP primary** | Project + retainer INR | Unvalidated proposal |
| SaaS subscription | Post-pilot | Seats / leads / month | Unvalidated proposal |
| Marketplace GMV commission | **Future** | % of GMV | Unvalidated placeholder — separate from SaaS |
| Pass-through API / messaging fees | When channels enabled | Cost + optional markup | Separate line — not “profit” |
| GST | On taxable supplies | Statutory | **Pending CA review** — not a “fee plan” |

---

## 2. Agency services — proposed pilot SKUs (**unvalidated**)

| SKU | What’s included | Proposed band (INR) | Validation experiment |
| --- | --- | --- | --- |
| Lead CRM Pilot (14–30 days) | Setup, import, training, weekly review | **₹25,000–₹75,000** one-time | Offer to 5 agencies; measure accept/reject (`VALIDATION.md`) |
| Implementation sprint | Custom fields, forms, light automation (n8n per `COMPLIANCE.md`) | **₹50,000–₹1,50,000** | Scope-bound SOW; timebox hours |
| Retainer | Ops support, CRM hygiene, reporting | **₹15,000–₹50,000**/month | Convert ≥1 pilot |

**Assumption:** Bands are order-of-magnitude relative to competitor SaaS (Manychat tens of USD; Collabstr hundreds of USD) and India agency project norms — **not** survey-backed.

**Pending founder approval:** Exact pilot price and refund policy.

---

## 3. SaaS subscription — proposed plans (**unvalidated**)

Shared segment names: Creators, Brands, Agencies, Businesses.

| Plan (draft name) | Intended segment | Proposed list (INR/mo) | Usage limits (draft) | Notes |
| --- | --- | --- | --- | --- |
| Starter | Businesses / solo | **₹999–₹1,999** | 1 org, 2 users, 500 leads | CRM only; no Meta scale automation |
| Growth | Agencies | **₹4,999–₹9,999** | 5 users, 5k leads, 3 clients | Multi-client light |
| Scale | Agencies / Brands | **Custom** | Custom | Post product-market fit |

**Competitor anchors (observed, not Growexa prices):** Influish creator Pro ₹499/mo; Manychat Essential ~$17/mo; see `COMPETITORS.md`.

**Usage limit meters (proposed):** seats, active leads, form submissions/month. **Not** Active Contacts cloning Manychat until product exists.

**Pending founder approval:** Plan names, meters, and whether Creators get a separate SKU in SaaS phase.

---

## 4. Marketplace GMV — future only (**unvalidated**)

| Rule | Draft | Status |
| --- | --- | --- |
| Platform take-rate | **5–15%** of creator payout or brand spend | Placeholder |
| Escrow | Hold until deliverable approval | Future design |
| Brand publishing fee | Flat fee alternative to % | Optional future |
| Separation | Marketplace GMV **must not** be mixed into SaaS MRR or agency fee in reporting | Required for `COST_MODEL.md` |

**Do not** publish marketplace pricing on the MVP website.

---

## 5. Pass-through API & messaging fees (separate)

When Instagram/WhatsApp features ship (post Meta gates in `COMPLIANCE.md`):

| Cost type | Treatment | Example public list rate |
| --- | --- | --- |
| WhatsApp Cloud API | Pass-through to client **or** included with markup — **decision pending** | India marketing **$0.0118**/delivered msg; utility/service **$0.0014** (Meta rate card effective 2026-10-01; see sources) |
| OpenAI / LLM | Pass-through or included quota | Model list prices on OpenAI pricing page |
| Payment gateway | Deducted from collections | Razorpay domestic platform fee **2%** + GST on fee (public pricing) |

**Proposed decision:** Invoice pass-through as a **separate line item** from Growexa subscription/service fee so contribution margin stays honest (`COST_MODEL.md`).

**Pending founder approval:** Markup % on pass-through (0% vs cost-plus).

---

## 6. GST & tax rules (**pending CA review**)

| Topic | Working note | Status |
| --- | --- | --- |
| GST on agency services | Likely taxable supply; rate **pending CA** | Blocker for invoices |
| GST on SaaS subscriptions | SaaS/OIDAR treatment for India customers **pending CA** | Blocker |
| GST on marketplace | GMV vs commission base **pending CA** | Future |
| GST on Razorpay fees | Razorpay states **18% GST on platform fee** (not on full transaction) | Verified from public Razorpay pricing page — still confirm accounting with CA |
| Input tax credit | Depends on registration & invoices | Pending CA |

**CA review required** before any public pricing page, FAQ tax statements, or ToS payment clauses (downstream tickets SCRUM-81 / SCRUM-85 / SCRUM-88 blocked by this ticket’s outcomes).

---

## 7. Validation experiments (pricing)

| Experiment | Segment | Method | Success signal | Evidence location |
| --- | --- | --- | --- | --- |
| E1 Pilot price card | Agencies | Present ₹ band in sales calls | ≥2 verbal accepts or written intent | `VALIDATION.md` log |
| E2 Van Westendorp lite | Agencies / Businesses | 4 price questions | Median acceptable band documented | `VALIDATION.md` |
| E3 SaaS willingness | Businesses | Mock pricing page (private) | Click “request access” ≥30% of interviewees | `VALIDATION.md` |
| E4 Marketplace take-rate | Brands | **Defer** until marketplace phase | N/A | Future |

**No fabricated interview results.** Evidence log starts empty.

---

## 8. Assumptions

1. INR is default currency for India pilots.
2. Agency cash lands before SaaS MRR.
3. Competitor public prices are anchors only.
4. GST rate for Growexa supplies is **not asserted** here.

---

## 9. Pending founder approval

1. Lock pilot SKU price and what’s included/excluded.
2. Approve or reject draft SaaS plan table.
3. Decide pass-through markup policy.
4. Authorize CA engagement for GST.
5. Forbid marketplace take-rate publication until future phase.

---

## 10. Blockers

| ID | Blocker | Required human action |
| --- | --- | --- |
| B-BR-1 | Pricing unvalidated | Run E1–E3; founder selects number |
| B-BR-2 | GST treatment unknown | CA written opinion |
| B-BR-3 | Pass-through billing UX undefined | Product decision after Meta phase |
| B-BR-4 | Marketplace GMV rules incomplete | Intentionally deferred |

---

## 11. Sources

| Topic | URL |
| --- | --- |
| Influish pricing | https://influish.com/pricing |
| Manychat pricing | https://manychat.com/pricing |
| Collabstr pricing | https://collabstr.com/pricing |
| Meta WhatsApp pricing | https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing |
| WhatsApp India list rates (compiled CSV citing Meta) | https://cdn.sanity.io/files/g0uabhxk/production/dbae434c5588e0cce4a62856111adb90412cb9b1.csv |
| Razorpay pricing | https://razorpay.com/pricing/ |
| OpenAI pricing | https://platform.openai.com/docs/pricing |

---

## 12. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial unvalidated pricing rules for SCRUM-27 |
