# GST & Marketplace Compliance (SCRUM-269)

| Field | Value |
| --- | --- |
| Date | 2026-12-01 |
| Status | **Explicit pending blocker** — no CA/legal approval invented |

## Proposed service-pilot flows (MVP)

| Flow | Description | Settlement live? |
| --- | --- | --- |
| Agency pilot invoice | Manual invoice for Lead CRM pilot (₹ band from `BUSINESS_RULES.md`) | **No** — pending CA + founder price lock |
| SaaS subscription | Recurring Growexa fee | **No** — billing epic not shipped |
| Meta/WA pass-through | Cost pass-through line item | **No** — pending markup policy |
| Marketplace GMV / TDS | Creator payouts, marketplace GST | **Out of MVP** — review before activation |

## Working notes (not legal advice)

Aligned with `docs/BUSINESS_RULES.md` §6 and `docs/COST_MODEL.md`:

- GST rates for Growexa supplies: **not asserted**
- Razorpay public: **18% GST on platform fee** (verify accounting with CA)
- Marketplace GST/TDS/settlement: **separate review before marketplace activation**

## Evidence log

| Item | Status |
| --- | --- |
| CA engagement authorized by founder | **Pending** |
| Written CA memo on pilot GST | **None** |
| Written CA memo on marketplace GST/TDS | **None** — marketplace not activating |
| Live settlement / auto-invoicing | **Blocked** |

## Acceptance for this ticket

- Written evidence **or** explicit pending blocker — **blocker recorded** (B-GST-1).
- No live settlement before approval — **enforced by product gates** (billing/marketplace unavailable).

## Blockers

| ID | Action owner |
| --- | --- |
| B-GST-1 | Founder engages CA; archive written advice here before any taxable invoice automation |
| B-GST-2 | Marketplace GST/TDS review before marketplace go-live (future) |
