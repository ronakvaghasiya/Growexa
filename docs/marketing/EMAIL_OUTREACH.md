# Email Outreach Campaign Prep (SCRUM-298 / T-274)

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Status | Sequences drafted — **no sends without owner approval** |
| Related | Website contact consent; `privacy` page |

## Legal / consent basis (owner review)

| List type | Proposed basis | Gate |
| --- | --- | --- |
| Inbound `/contact` | Consent (recorded) | May reply/nurture per privacy draft |
| Warm intros | Soft opt-in via introducer | Confirm before first email |
| Cold purchased/scraped | **Forbidden** | Do not load |

**Unsubscribe:** Every outbound includes plain-text opt-out. Honor within 48h; set `do_not_contact=true`.

**Rate limits (proposed):** ≤30 cold-ish emails/day/sender until reply rate known; no parallel ESP blasts.

---

## Sequence A — Agency warm / inbound

**Subject options:**  
1. Lead CRM pilot for {{company}}  
2. Follow-up: pipeline for {{company}} inquiries  

**Email 1**

```
Hi {{first_name}},

Thanks for {{inbound_or_intro_context}}.

Growexa runs scoped Lead CRM pilots for agencies: capture → qualify → follow-up in a tenant-isolated workspace. We do not promise Meta-scale automation or marketplace GMV in the pilot.

If useful, I can share a 10-minute demo and a one-page SOW outline. Pricing is quoted per engagement (not public list yet).

Reply “demo” or pick a time: {{calendar_or_contact_url}}

Opt out: reply “unsubscribe”.
— {{sender}}
```

**Email 2 (day 4)** — soft bump + `/resources` checklist link.  
**Email 3 (day 10)** — close-the-loop; stop.

---

## Sequence B — Business SMB (only with consent basis)

Shorter: problem (lost inquiries) → demo CTA → unsubscribe. No price numbers.

---

## Suppression

Maintain `suppression.csv` privately (not in git): email, reason, date.  
Sync with prospect tracker `do_not_contact`.

**Evidence:** 0 campaign emails sent by agent (2026-12-02).

**Blocker B-MKT-298:** Owner + counsel confirm consent basis before any cold send.
