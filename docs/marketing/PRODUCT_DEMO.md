# Product Demo Script (SCRUM-293 / T-269)

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Length | 8–12 minutes |
| Data | **Dummy only** — never live customer PII |
| Env | Local/staging dashboard with seed or empty tenant |

## Integrity

| Label | Meaning |
| --- | --- |
| **Live** | Implemented and demoable without external keys |
| **Gated** | Code exists but fail-closed without credentials/approval |
| **Planned** | Roadmap only — say “planned,” do not demo as live |

---

## 1. Preflight

1. Use a dedicated demo org; wipe or use synthetic leads named `Demo Agency Lead 1…`.
2. Confirm website `/contact?intent=demo` works for follow-up CTA.
3. Do not enable Meta/WhatsApp/Razorpay sends in demo unless keys + approval exist (they usually don’t).

---

## 2. Script

### 0:00 — Frame (1 min)

> Growexa’s paid path today is agency services + a Lead CRM pilot. Marketplace and Meta-scale automation are planned/gated—not what we’re selling in this walkthrough.

Show website home + `/for/agencies`. Point at illustrative pipeline preview labeled “not live data.”

### 1:00 — Problem (1 min)

Agency leads in sheets/DMs; no shared stages; hard to prove follow-up discipline.

### 2:00 — Capture → qualify (3 min) **Live**

1. Open dashboard Lead CRM list (empty or dummy).
2. Create lead: name, email, source `website_demo`, notes.
3. Move stages: New → Contacted → Qualified.
4. Assign owner; add follow-up note.
5. Show tenant isolation verbally: “each organization_id is hard-scoped.”

### 5:00 — Reporting honesty (1 min)

Show counts that exist (volume by stage). Explicitly: no vanity ROI charts invented for the deck.

### 6:00 — Planned / gated callouts (2 min)

| Feature | Status to say |
| --- | --- |
| Instagram / WhatsApp automation | Gated — compliance + credentials |
| AI Studio assists | Gated / cost-gated |
| Marketplace booking | Planned — out of MVP |
| Billing charges | Fail-closed without Razorpay + price approval |

### 8:00 — CTA (1–2 min)

> Next step is a scoped pilot SOW. Pricing is on inquiry. We’ll send a proposal template for legal review—no guaranteed lead volume.

Point to `/contact?intent=pilot` and `/resources` checklist.

---

## 3. Recording notes

- Prefer silent UI capture + voiceover; avoid showing `.env` or admin secrets.
- Watermark slides/video: “Demo data — not a customer case study.”
- Store recordings outside git if they contain any real emails.

---

## 4. Evidence log

| Date | Artifact | Owner |
| --- | --- | --- |
| 2026-12-02 | Script + website illustrative preview | Agent |
| — | Recorded video URL | *Pending owner* |
