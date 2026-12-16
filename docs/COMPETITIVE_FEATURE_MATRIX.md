# Competitive feature matrix — Growexa × Influish

| Field | Value |
| --- | --- |
| Research date | **2026-12-15** |
| Growexa HEAD | `4148aef` Batch K |
| Influish method | Public pages + store listings only |

### Status vocab

**Growexa:** `fully implemented+locally verified` · `implemented not verified` · `partial` · `UI only` · `simulated only` · `externally blocked` · `missing`

**Influish:** `verified` (independently exercised) · `publicly advertised` · `unknown` · `confirmed unavailable`

---

## Creator surface

| Feature | Influish | Growexa |
| --- | --- | --- |
| Mobile iOS/Android app | publicly advertised (+ store listings) | missing |
| Instagram Auto-DM (comment keyword → DM) | publicly advertised (`/best-auto-dm-tool`, pricing) | simulated only (native builder + sim inbox); live send externally blocked |
| Meta official API auth (no password) | publicly advertised | partial (OAuth shell); live externally blocked |
| Unlimited Auto-DM on Pro | publicly advertised | missing (no live product) |
| Paid / barter brand collab apply | publicly advertised | partial (schema/discovery); commercial externally blocked (`marketplaceLive`) |
| Collab rate calculator | publicly advertised | missing |
| Invoice generator | publicly advertised | missing (platform invoices ≠ creator invoice tool) |
| InCam creator camera | publicly advertised | missing |
| Instagram health / insights | publicly advertised | partial (analytics shells); Meta insights gated |
| AI caption / content tools | publicly advertised | partial (AI Studio needs OPENAI) |
| Creator wallet / payout | publicly advertised | partial (payouts admin reads); paymentsProvider off |
| Referral earning | publicly advertised | docs-complete / missing runtime |
| Free + Pro ₹499 / Yearly ₹999 | publicly advertised | externally blocked (price lock) |
| ≥1k followers for paid collabs | publicly advertised | unknown / N/A until marketplace live |

## Brand / business surface

| Feature | Influish | Growexa |
| --- | --- | --- |
| Hire creators / campaign create | publicly advertised (`/brand`) | partial (list + draft via `localCatalogWrites`); publish externally blocked |
| 0% commission on creator pay | publicly advertised | unknown (take-rate not locked) |
| Campaign publishing fee | publicly advertised (amount unknown) | missing / unknown |
| Smart filters (niche/city/followers) | publicly advertised | fully implemented+locally verified (discovery filters) — **empty/fixture data** |
| Campaign chat | publicly advertised | partial (schema); live unknown |
| Escrow / hold payment until approval | publicly advertised | externally blocked (Razorpay) |
| Meta-verified creator insights for brands | publicly advertised | externally blocked |
| Brand self-serve pricing page | unknown / not primary | UI only (inquiry pricing) |

## Agency surface

| Feature | Influish | Growexa |
| --- | --- | --- |
| Multi-brand workspace | publicly advertised (`/agency`) | fully implemented+locally verified (local agency paths) |
| Client permissions / approvals / tasks | unknown | fully implemented+locally verified |
| Agency billing seats | unknown | externally blocked (`billingLive`) |

## Growexa differentiation (not Influish public center)

| Feature | Influish | Growexa |
| --- | --- | --- |
| AI Lead CRM pipeline | unknown | fully implemented+locally verified |
| Super-admin finance/P&L/tax planning | unknown | fully implemented+locally verified (planning; filings blocked) |
| Support tickets + notifications | unknown | fully implemented+locally verified |
| CMS draft/publish | unknown | fully implemented+locally verified |
| Regional media directory + CSV import | confirmed unavailable on public IA | partial (fixture import); prod CSV externally blocked |
| Unified IG+WA inbox product | unknown (Auto-DM ≠ full inbox) | simulated only |
| n8n OEM visual builder | unknown | externally blocked (B-N8N-1); native canvas separate |
| WhatsApp Cloud automation | unknown / not primary on pricing | partial / externally blocked |
| Tenant RLS + admin MFA | unknown | fully implemented+locally verified (local) |
| Staging/production deploy | verified live product exists | externally blocked (no host) |

## Influish claims — evidence class

| Claim (homepage 2026-12-15) | Class |
| --- | --- |
| “Trusted by 1,11,323+ businesses” (counter varies) | publicly advertised |
| “~2.2M total live creators” / “5,336 joined yesterday” (counters move) | publicly advertised |
| “₹31 Cr+ Campaign Value” | publicly advertised |
| “#7 On App Store” / “Most Affordable Auto-DM” | publicly advertised |
| “Powered by Official Meta APIs” | publicly advertised; Meta partner badge **unknown** |
| Paid collabs guaranteed | confirmed unavailable (FAQ: not guaranteed) |

---

## Sources (Influish)

| Page | URL | Accessed |
| --- | --- | --- |
| Home | https://influish.com/ | 2026-12-15 |
| Creator | https://influish.com/creator | 2026-12-15 |
| Brand | https://influish.com/brand | 2026-12-15 |
| Agency | https://influish.com/agency | 2026-12-15 |
| Auto-DM | https://influish.com/best-auto-dm-tool | 2026-12-15 |
| Pricing | https://influish.com/pricing | 2026-12-15 |
| Creator program | https://influish.com/creator-program | 2026-12-15 |
| Inaya | https://influish.com/whoisinaya | 2026-12-15 |
| Contact | https://influish.com/contact-us | 2026-12-15 |
| Blog | https://influish.com/blog | 2026-12-15 |
| Terms | https://influish.com/terms-and-conditions | 2026-12-15 |
| Privacy | https://influish.com/privacy-policy | 2026-12-15 |
| Mobile download | https://mobile-app.influish.com/ | 2026-12-15 (link observed) |
| App Store | https://apps.apple.com/in/app/influish-home-of-creators/id1671758208 | 2026-12-15 |
| Play Store | https://play.google.com/store/apps/details?id=com.influencer.marketing | 2026-12-15 (listing via search) |

Screenshots: `docs/assets/market-readiness/`.
