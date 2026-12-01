# Employer Policy & IP Boundaries (SCRUM-271)

| Field | Value |
| --- | --- |
| Date | 2026-12-01 |
| Status | **Pending owner review** — no invented approvals |

## Intent

Document moonlighting, IP ownership, and separation of personal project resources for Growexa so the repo never assumes employer permission.

## Checklist for owner (human)

1. Read current employer employment agreement / moonlighting / IP assignment clauses.
2. Confirm Growexa is personal / permitted side work under that policy (or obtain written exception).
3. Confirm no employer secrets, code, datasets, or paid SaaS seats are used in this workspace.
4. Confirm device / cloud accounts used for Growexa are personal or explicitly approved.
5. Record decision below with date.

## Evidence log

| Item | Status |
| --- | --- |
| Owner reviewed employer policy | **Pending** |
| Written exception (if required) | **None on file** |
| Employer secrets/resources in repo | **None intended** — CI/env secrets must stay personal/Growexa |
| Unresolved restrictions | **Unknown until owner completes review** |

## Repo hygiene (agent-enforced)

- Do not copy employer-proprietary code into Growexa.
- Do not use employer cloud credentials in `.env.local`.
- Do not invent “approved by employer” claims.

## Blocker

**B-IP-1:** Owner (Ronak) must complete the checklist and update this file with a dated decision before treating SCRUM-271 as fully cleared for commercial release risk. Ticket may stay **In Progress** until that human action.
