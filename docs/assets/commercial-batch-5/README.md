# Commercial Batch 5 evidence

Module fills (2026-12-02):

- Agency workspace settings write (`/app/agency/settings` + `/api/agency/settings`)
- Invite accept/redeem (`/invite/agency`) with one-time out-of-band redeem link — **SMTP email still blocked**
- CRM follow-up cancel + reschedule (DB actions)
- AI Studio: honest “provider not configured” without `OPENAI_API_KEY`; live generate path when key present
- Admin login AAL1 → `/mfa` directly (no `/admin` bounce)

Optional screenshots may be added here after local seed + migration apply. Do not invent GMV or claim production-ready.
