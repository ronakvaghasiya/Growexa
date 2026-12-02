# Qualified Prospect Tracker (SCRUM-296 / T-272)

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Schema | `prospects.template.csv` |
| Rule | **No unauthorized scraping**; manual / permissioned sources only |

## Allowed sources

| Source | OK? | Notes |
| --- | --- | --- |
| Owner network / referrals | Yes | Record introducer |
| Inbound website `/contact` | Yes | Consent already captured |
| Public company pages (manual research) | Yes | No bulk harvest bots |
| Purchased lists / LinkedIn scrape | **No** | Unless counsel + consent basis documented |
| Conference badge photos OCR | **No** | Without explicit consent |

## Qualification rubric (agency P0)

| Field | Pass if |
| --- | --- |
| Segment | Agency or Business with inbound leads |
| Size proxy | ≥1 teammate handling inquiries OR >~20 leads/mo (their estimate) |
| Pain | Admits pipeline/tooling gap |
| Budget signal | Has paid for tools/VA/ops OR will discuss fees |
| Fit | India-reachable timezone preferred; English OK |

**Disqualify:** wants Meta Auto-DM only with no CRM willingness; marketplace-only buyers for MVP.

## CSV columns

See `prospects.template.csv`. Deduplicate on `email` then `linkedin_url` then `company_name+domain`.

## Evidence

| Date | Prospects loaded | Notes |
| --- | --- | --- |
| 2026-12-02 | **0** | Empty template only — no invented rows |

Owner fills tracker offline or in a private sheet; do not commit personal data to git.
