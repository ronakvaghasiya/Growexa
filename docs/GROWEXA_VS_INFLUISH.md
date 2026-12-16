# Growexa vs Influish — competitive narrative

| Field | Value |
| --- | --- |
| Research date | **2026-12-15** |
| Influish access | Public web + App Store/Play listings only — **no auth bypass** |
| Growexa baseline | HEAD `4148aef` (Batch K) · local Supabase |
| Companion | `COMPETITIVE_FEATURE_MATRIX.md`, `FINAL_MARKET_READINESS_AUDIT.md` |

---

## One-line verdict

**Influish is a live India creator-marketplace + Auto-DM consumer product; Growexa is a broader B2B SaaS scaffold that is not yet commercially live.** Growexa cannot beat Influish *today* on creator acquisition or live IG automation; it can only win later on agency CRM depth, honesty/compliance posture, and multi-module ops — **if** Meta/Razorpay/staging gates clear.

---

## Positioning contrast

| Dimension | Influish (observed public) | Growexa (repo + local) |
| --- | --- | --- |
| Primary job | Creator growth (Auto-DM) + brand–creator campaigns | Agency CRM + automation + marketplaces + admin ops (full 20-epic SaaS) |
| Go-to-market | Mobile-first app (iOS/Android) + marketing site | Web apps (website / dashboard / admin) — **no public mobile app** |
| Pricing transparency | High for creators (Free / Pro ₹499/mo / Pro Yearly ₹999/yr) | Inquiry / draft catalog — **no founder-approved public list prices** |
| Live Meta IG | **Publicly advertised** as Meta API Auto-DM | Schema + OAuth/webhook shells + **simulated** inbox/builder; live send fail-closed |
| Marketplace | Live campaign apply/hire narrative + wallet claims | Schema + discovery reads + `localCatalogWrites`; `marketplaceLive=false` |
| Agency | Workspace marketing on `/agency` | Strong local CRM/agency write paths (seeded E2E) |
| Trust claims | Large creator/business counts, ₹31 Cr+ campaign value, App Store rank | Honest ₹0 revenue; no invented social proof |

---

## Where Influish leads (evidence-backed)

1. **Live Auto-DM product narrative** — dedicated page `https://influish.com/best-auto-dm-tool`; keyword comment→DM advertised; Pro “Unlimited Auto-DM” on pricing.
2. **Mobile distribution** — App Store + Google Play; download CTA → `https://mobile-app.influish.com/`.
3. **Creator marketplace liquidity claims** — homepage counters (creators joined / total creators / businesses) update live on page; treat as **marketing claims**, not independently audited GMV.
4. **India creator price point** — ₹999/year Pro Yearly is a hard consumer wedge Growexa has not locked.
5. **Brand 0% commission + campaign publishing fee model** — clearly messaged on `/brand` FAQ (publishing fee amount still **unknown** publicly).

## Where Growexa can lead (code/local only — not market-proven)

1. **Agency multi-client ops** — clients, permissions, approvals, tasks, reports with local verification (EP-16). Influish agency depth behind auth is **unknown**.
2. **AI Lead CRM pipeline** — capture → qualify → assign with seeded E2E (EP-08). Not Influish’s public center of gravity.
3. **Operator / finance admin** — support, CMS, coupons, expenses, P&L planning, tax planning, credits, usage, commissions/payouts **reads** (Batches A–H). Influish admin stack **unknown**.
4. **Regional media marketplace** — Gujarat-oriented schema + fixture CSV import (EP-14). Not observed on Influish public IA.
5. **Fail-closed commercial honesty** — live flags off until approvals; Influish marketing is aggressive (users dispute collab guarantees in store reviews — **user feedback**, not product absence).

## Where Growexa is behind even as code

| Gap | Status |
| --- | --- |
| Live IG/WA send | `externally blocked` (Meta App Review) |
| Live billing | `billingLive=false`; Razorpay keys absent |
| Commercial marketplace/campaigns | flags false |
| Production / staging hosts | none |
| Mobile apps | missing |
| Paid customers / revenue | ₹0 |

---

## User feedback on Influish (classified)

| Signal | Class | Notes |
| --- | --- | --- |
| Google Play ~3.3★ / ~4.7K reviews; 10L+ downloads (Play copy) | Public listing | Observed 2026-12-15 via search/listings |
| App Store ~4.0★ / ~1.3K ratings (IN) | Public listing | Observed |
| Complaints: paid Pro without collabs; campaigns “full”; refund friction | User feedback | Recurring themes in Play/AppRecs/MWM aggregators — **not** verified as fraud |
| Praise: Auto-DM time-save; affordability | User feedback | Mixed with 1★ spikes |
| “Meta verified / official APIs” | Publicly advertised | Independent Meta partner badge verification **unknown** |

Growexa must **not** copy Influish’s overclaim pattern; store backlash is a wedge for “honest access, not guaranteed collabs.”

---

## Strategic implication

Compete on **agency + CRM + compliance-first India SaaS**, not on ₹499 Auto-DM alone. Auto-DM parity is a **pay-for / Meta-gated** workstream; regional media + agency CRM are **lead** opportunities Influish does not publicly emphasize.

Sources: Influish public pages listed in `COMPETITIVE_FEATURE_MATRIX.md` §Sources; Growexa `PRODUCT_GAP_AUDIT.md`, feature flags, local DB seed labels.
