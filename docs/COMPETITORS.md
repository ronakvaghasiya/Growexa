# Growexa Competitor Analysis

| Field | Value |
| --- | --- |
| Research date | 2026-12-01 |
| Ticket | SCRUM-26 |
| Epic | SCRUM-5 |
| Status | Draft — public-page evidence only |
| Related docs | `PRD.md`, `BUSINESS_RULES.md`, `VALIDATION.md` |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Observed** | Feature/price stated on a public page fetched/cited below |
| **Hypothesis** | Interpretation for Growexa positioning; not a competitor claim |
| **Unknown** | Not published or not verified on research date |
| **Assumption** | Internal planning assumption |

---

## 1. Scope and method

**In scope:** Influish, Manychat, plus two relevant alternatives with public pricing/pages: **Collabstr** (creator marketplace) and **Later Influence** (influencer platform; quote-only).

**Method:** Public marketing/pricing/help pages only. No mystery shopping invoices, no scraped private dashboards, no fabricated feature claims.

**Out of scope:** Paid demos, private rate cards, user reviews treated as fact.

---

## 2. Competitor matrix (dated 2026-12-01)

| Dimension | Influish | Manychat | Collabstr | Later Influence |
| --- | --- | --- | --- | --- |
| Primary job | Creator tools + brand–creator campaigns (India-leaning) | Social messaging automation / inbox | Creator marketplace hire + campaigns | Influencer campaign platform (+ services) |
| Segments served (observed) | Creators, brands/agencies | Creators, social-first businesses, teams | Brands/agencies hiring creators | Brands running influencer programs |
| Pricing model (observed) | Creator Free / Pro ₹499/mo / Pro Yearly ₹999/yr; brand 0% commission + separate campaign publishing fee | Free → Essential $17/$14 → Pro $39/$29 → Business $99/$69 → Advanced $199/$139 (mo/annual equiv.); Active Contact metering | Free (10% hiring fee) / Pro $249/mo annual / Premium $333/mo annual / Enterprise from $1,000/mo annual | Quote-only for Influence platform; no public list price |
| Plan limits (observed) | Pro: unlimited Auto-DM (subject to Meta rules); collab access subject to ~1k followers | Essential: 250 Active Contacts, 2 channels (no WA); Pro: 2,500 Active Contacts, 3 channels incl. WhatsApp | Pro: 1 campaign/mo, 10% fee; Premium: unlimited campaigns, 5% fee | Unknown (not published) |
| IG / WA automation | Auto-DM observed for IG comments/keywords | Official Meta Business Partner claim on pricing FAQ; IG + WA on Pro+ | Hiring/marketplace focus; not positioned as Manychat-class automation | Unknown for automation depth |
| CRM / leads | Creator tools + campaign chat (observed marketing) | Lead capture, tags, inbox, broadcasts (observed) | Campaign applications + chat before hire | Campaign workflow (marketing claims) |
| Marketplace / GMV | Brand campaigns; 0% commission on creator earnings (stated) | N/A (automation SaaS) | Escrow + hiring fee 10%/5% | Influencer program tooling |
| India relevance | Strong (INR pricing, India brand page) | Global USD pricing; tax by billing country | Global marketplace | Global enterprise-leaning |
| Sources | See §4 | See §4 | See §4 | See §4 |

---

## 3. Feature comparison (Growexa-relevant)

| Capability | Influish | Manychat | Collabstr | Later Influence | Growexa MVP posture (`PRD.md`) |
| --- | --- | --- | --- | --- | --- |
| Lead CRM / pipeline | Partial / Unknown depth | Strong messaging CRM | Hiring pipeline, not general SMB CRM | Campaign ops CRM-like | **In MVP** |
| Comment-to-DM automation | Observed (Auto-DM) | Observed | Not core | Unknown | **Out of MVP at scale** (Meta gate) |
| WhatsApp messaging | Unknown / not primary on pricing page | Observed on Pro+ | Not core | Unknown | **Out of MVP at scale** |
| Creator–brand marketplace | Observed | No | Observed | Influence platform | **Future** |
| Agency multi-client | Brand/agency campaigns | Team seats / Business plan | Agency/Enterprise tier | Services + platform | Agency pilot **in MVP** |
| Self-serve pricing transparency | High (creator) | High | High | Low (quote) | Placeholders only until validated |

### Observed vs hypothesis

| Statement | Type |
| --- | --- |
| Influish Pro is ₹499/month or ₹999/year on public pricing page | **Observed** |
| Manychat Pro includes WhatsApp among selectable channels and 2,500 Active Contacts | **Observed** (help center + pricing) |
| Collabstr Free/Pro charge 10% hiring fee; Premium 5% | **Observed** |
| Later Influence has no public list price | **Observed** |
| Growexa should not compete on Auto-DM price alone in MVP | **Hypothesis** |
| Agencies will pay Growexa for Lead CRM + services before marketplace | **Hypothesis** / aligns with `PRD.md` proposed decision |
| Influish “90K+ brands” App Store claim accuracy | **Unknown** (marketing claim; not independently verified) |

---

## 4. Source log

| Competitor | Page | URL | Accessed |
| --- | --- | --- | --- |
| Influish | Home | https://influish.com/ | 2026-12-01 |
| Influish | Pricing | https://influish.com/pricing | 2026-12-01 |
| Influish | Brand | https://influish.com/brand | 2026-12-01 |
| Influish | App Store listing | https://apps.apple.com/us/app/influish-home-of-creators/id1671758208 | 2026-12-01 |
| Manychat | Pricing | https://manychat.com/pricing | 2026-12-01 |
| Manychat | Pro plan help | https://help.manychat.com/en/articles/17742197-pro-plan | 2026-12-01 |
| Manychat | Essential plan help | https://help.manychat.com/en/articles/17742191-essential-plan | 2026-12-01 |
| Manychat | Plan chooser help | https://help.manychat.com/en/articles/17742215-manychat-subscription-how-to-choose-the-right-one-for-you | 2026-12-01 |
| Collabstr | Pricing | https://collabstr.com/pricing | 2026-12-01 |
| Later | Influence pricing | https://later.com/influencer-marketing-platform/pricing/ | 2026-12-01 |

**Note:** Manychat states a pricing model introduced **2026-03-02**; plan availability may vary by region — treat USD figures as list anchors, not India-final quotes.

---

## 5. Plan limits & unknowns summary

| Competitor | Known limits | Unknowns |
| --- | --- | --- |
| Influish | Creator Free vs Pro feature split; yearly ₹999; collab eligibility ~1k followers; 0% commission claims | Exact brand campaign publishing fee amounts; agency seat pricing; Auto-DM Meta enforcement details |
| Manychat | Active Contacts per plan; channel caps; overage $/contact; inbox seats | Exact India tax-inclusive checkout; historical plan grandfathering for old accounts |
| Collabstr | Campaigns/mo; hiring fee %; analytics post caps | Monthly vs annual non-discounted sticker if billed monthly (page emphasizes annual) |
| Later Influence | Platform vs Platform+Services packaging | All dollar amounts; seat/creator caps |

---

## 6. Implications for Growexa (hypothesis)

1. **Do not launch MVP as “Manychat cheaper clone.”** Manychat already owns messaging automation; Meta compliance is table stakes and a Growexa blocker (`COMPLIANCE.md`).
2. **Do not launch MVP as “Influish marketplace.”** Marketplace trust + GMV is future; Influish already prices creator tools aggressively in INR.
3. **White space for MVP:** agency-delivered **Lead CRM** + implementation for Agencies/Businesses — adjacent to Collabstr/Later campaign ops but not requiring marketplace escrow on day one.
4. **Pricing anchors for experiments (not Growexa prices):** creator tools ~₹499/mo; messaging SaaS ~$15–$40/mo entry; marketplace SaaS hundreds USD/mo + % fees — see `BUSINESS_RULES.md` placeholders.

---

## 7. Assumptions

1. Public pages reflect currently offered plans as of research date.
2. USD Manychat prices exclude tax (stated on pricing page).
3. Competitive set is sufficient for Sprint 01 planning; deeper category map can follow validation interviews.

---

## 8. Pending founder approval

1. Confirm competitive set is adequate or add India-specific agency CRMs.
2. Confirm Growexa will **not** claim Meta Business Partner status unless independently true.
3. Approve that marketplace competitors inform **future** roadmap only.

---

## 9. Blockers

| ID | Blocker | Required human action |
| --- | --- | --- |
| B-COMP-1 | No hands-on competitor product trials | Optional: founder trials with screenshots logged as Observed |
| B-COMP-2 | Later / Aspire-class quote-only vendors lack list prices | Request demo quotes only if marketplace phase prioritized |
| B-COMP-3 | No customer preference data vs named competitors | Run `VALIDATION.md` interview scripts |

---

## 10. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial evidence matrix for SCRUM-26 |
