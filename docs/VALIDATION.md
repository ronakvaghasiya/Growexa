# Growexa Customer Validation — Willingness to Pay

| Field | Value |
| --- | --- |
| Research date | 2026-12-01 |
| Ticket | SCRUM-33 |
| Epic | SCRUM-5 |
| Status | Scripts + experiment designs ready; **evidence log empty** |
| Related docs | `PRD.md`, `BUSINESS_RULES.md`, `COMPETITORS.md`, `COST_MODEL.md` |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Hypothesis** | Unproven belief |
| **Script** | Suggested interview guide — not a completed interview |
| **Evidence** | Real interview/pilot outcome with date and source |
| **Forbidden** | Fabricated quotes, fake logos, invented conversion rates |

**Hard rule:** Do not invent interviews, paid pilots, or NPS. If no row exists in §5, **no evidence exists**.

---

## 1. Hypotheses to test

Aligned with segments in `PRD.md`: **Creators**, **Agencies**, **Businesses** (Brands primarily via agencies in MVP).

| ID | Hypothesis | Priority |
| --- | --- | --- |
| H1 | Agencies will pay ₹25k–₹75k for a 14–30 day Lead CRM pilot | P0 |
| H2 | Businesses will pay a monthly SaaS band in `BUSINESS_RULES.md` Starter range **after** seeing a working pipeline | P1 |
| H3 | Creators will not be the first cash segment; they may refer agencies/brands | P1 |
| H4 | Messaging automation (Manychat-like) is desired but **not** required to close first pilots | P0 |
| H5 | Marketplace GMV is not needed for first paid revenue | P0 |

---

## 2. Interview scripts

### 2.1 Agencies (primary)

**Recruit:** 8–12 agency founders/ops leads (influencer, performance, or social).

**Script (25–35 min)**

1. Walk me through how inbound leads arrive today (IG, WA, forms, referrals).
2. Where do those leads live after 48 hours? (tools)
3. What breaks when you have >1 client or >1 teammate?
4. Last time a lead went cold — what happened?
5. Have you paid for CRM, Manychat, Excel ops, or VAs? What and how much? (**do not** suggest Growexa price yet)
6. If a vendor set up a Lead CRM in 2 weeks and trained your team, would that be a project fee, monthly, or both?
7. **Price card (after value discussion):** Show band ₹25k / ₹50k / ₹75k pilot — which is “too cheap / OK / too expensive”?
8. What must be true for you to pay this month?
9. Competitors used? (prompt only if needed: Manychat, Influish, sheets)

**Capture fields:** Segment, tools, willingness band, objections, follow-up consent, date, interviewer.

### 2.2 Businesses (SMB)

**Recruit:** 8–12 D2C / local service / clinic / education SMBs with IG presence.

**Script (20–30 min)**

1. How do customers contact you on IG/WA/web?
2. Who follows up? How fast?
3. What does a “lost lead” cost you roughly? (order value × miss rate — their estimate)
4. Would you rather buy software or hire someone to run follow-ups?
5. Show mock Starter pricing band from `BUSINESS_RULES.md` — reaction.
6. Blockers: time, trust, Meta login fears, data privacy.

### 2.3 Creators

**Recruit:** 6–10 creators with ≥1k followers who receive brand/collab DMs.

**Script (15–25 min)**

1. How do you track brand inquiries today?
2. Have you paid for Influish/Manychat/other? Amount?
3. Would you pay for CRM-only without Auto-DM?
4. Referrals: do you work with an agency that might buy?

---

## 3. Paid-pilot experiment designs

### 3.1 Agency Lead CRM pilot (P0)

| Field | Design |
| --- | --- |
| Offer | 14–30 day Lead CRM setup + training (`PRD.md` MVP) |
| Price | From founder-approved band in `BUSINESS_RULES.md` (**pending approval**) |
| n | Target **3** paid pilots in validation window |
| Success | Cash collected + weekly scorecard: leads created, stage movement, follow-up SLA |
| Fail | Cannot close 1 paid pilot after 15 qualified sales conversations → revisit offer |
| Compliance | No Meta scale automation claims; n8n only per `COMPLIANCE.md` Mode A/B |

### 3.2 Business pilot (P1)

| Field | Design |
| --- | --- |
| Offer | Same CRM with business dashboard; optional agency-delivered |
| Price | Discounted pilot or first-month retainer |
| Success | Conversion to monthly paid after day 30 |
| Evidence | Usage logs + payment receipt |

### 3.3 Creator experiment (P2)

| Field | Design |
| --- | --- |
| Offer | Free/cheap CRM lite **or** interview-only — **do not** fake Auto-DM |
| Success | Learning + referrals, not primary revenue |
| Guardrail | Do not promise Influish-like Auto-DM until Meta gates clear |

### 3.4 Marketplace take-rate (deferred)

No experiment until marketplace is in-scope per `PRD.md`.

---

## 4. Metrics definitions

| Metric | Definition |
| --- | --- |
| Qualified conversation | Prospect matches segment + has lead volume problem |
| Verbal intent | States willingness to pay a number; not cash |
| Paid pilot | Invoice paid or documented bank transfer |
| Activation | ≥10 leads in CRM within 14 days |
| Retention signal | Agrees to next invoice / retainer |

---

## 5. Evidence log (actual only)

| Date | Segment | Type | Source / person | Outcome | Amount | Link / note |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | **No entries yet** | — | — |

_When evidence exists, add rows. Never backfill fictional rows._

---

## 6. Hypotheses vs evidence status

| ID | Status |
| --- | --- |
| H1–H5 | **Unvalidated** — no evidence rows |

---

## 7. Assumptions

1. Founders or designated sellers will run interviews (agent does not fabricate).
2. Competitor prices in `COMPETITORS.md` inform questions, not Growexa quotes.
3. Brands can be reached later via agency clients.

---

## 8. Pending founder approval

1. Approve pilot price before external offers.
2. Approve interview recruiting channels (warm network vs paid ads).
3. Assign owner for evidence log updates.
4. Set calendar window for “15 conversations” fail criterion.

---

## 9. Blockers

| ID | Blocker | Required human action |
| --- | --- | --- |
| B-VAL-1 | Zero interviews completed | Schedule agency interviews |
| B-VAL-2 | Pilot price not founder-approved | Decide band in `BUSINESS_RULES.md` |
| B-VAL-3 | No CRM demo environment yet | Build MVP shell or use Notion/Sheet proxy labeled as interim |
| B-VAL-4 | Cannot claim WTP in decks | Wait for §5 evidence |

---

## 10. Sources (design context only)

| Source | URL | Use |
| --- | --- | --- |
| Influish pricing | https://influish.com/pricing | Interview probe for creator spend |
| Manychat pricing | https://manychat.com/pricing | Interview probe for automation spend |
| Collabstr pricing | https://collabstr.com/pricing | Brand/agency tool spend probe |
| Growexa PRD | `docs/PRD.md` | Segment + MVP offer |

---

## 11. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial validation plan for SCRUM-33; empty evidence log |
