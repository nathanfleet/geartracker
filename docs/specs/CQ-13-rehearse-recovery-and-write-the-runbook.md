# CQ-13: Rehearse recovery and write the runbook

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Enabler |
| **Priority** | Must |
| **Size** | M |
| **Feature** | PRD §8 production readiness (backups, rollback, runbook) |
| **Depends on** | CQ-10 |
| **Blocks** | CQ-14 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **a written, rehearsed way to roll back a bad deploy, restore lost data and manage who can sign in**, so that **I can recover calmly when something goes wrong after my brother starts using the app**.

## Context

This is an Enabler: rehearsing a D1 restore, a deploy rollback and writing the runbook are operations tasks with no user-facing behaviour, so they can't ride inside a feature slice. It depends on CQ-10 because the restore-from-export procedure needs the export file. Everything here is a PRD §8 launch criterion.

## Scope

### In scope
- `docs/RUNBOOK.md` covering: add/remove an allowlisted user in Access; apply migrations; roll back a deployment; restore D1 with Time Travel; restore from an F-9 export; check free-tier usage and billing; monthly ops review checklist (first 3 months); support contact (the owner); availability stance (best effort, no SLO).
- Rehearse D1 Time Travel restore on a non-production database; record date and result in the runbook.
- Restore an F-9 export into a scratch database with a small script (`scripts/restore-export.*` *(assumed)*) and confirm record counts match.
- Rehearse rolling back a deployment in the Cloudflare dashboard; record the result.
- Record RPO (minutes within 7 days, else last export) and RTO (< 1 day).

### Out of scope
- Automated backups or alerts → not planned (PRD §8.3 decision)

## Slice through the stack

| Layer | Change |
|-------|--------|
| Data | Restore script writing an export JSON into a scratch D1 |
| Infra / config | Scratch D1 database (free) for rehearsals |
| Docs | `docs/RUNBOOK.md` |

## Acceptance criteria

- [ ] **AC-1:** Given a scratch D1 seeded with known data, when 5 rows are deleted and the database is restored with Time Travel to a timestamp before the delete, then all 5 rows are back; the runbook records the commands used and the date.
- [ ] **AC-2:** Given an F-9 export with 2 categories, 3 wishlist items and 4 owned items, when the restore script loads it into an empty scratch D1, then the same counts and field values are present (spot-check script compares the export with a re-export).
- [ ] **AC-3:** Given two production deployments, when the owner rolls back to the previous one in the dashboard, then the previous version serves traffic; the runbook records the steps.
- [ ] **AC-4:** Given `docs/RUNBOOK.md`, then it contains a section for each of: allowlist changes, migrations, rollback, Time Travel restore, export restore, free-tier usage check, monthly review, support contact, RPO/RTO.

## Production readiness owned by this story

- [ ] Backups and restore: Time Travel restore rehearsed; F-9 export re-imported into a scratch DB; RPO/RTO recorded (PRD §8.1)
- [ ] Availability: best effort, no SLO, documented (PRD §8.1)
- [ ] Owner's monthly dashboard review for 3 months defined (PRD §8.3)
- [ ] Rollback rehearsed once (PRD §8.5)
- [ ] Runbook at `docs/RUNBOOK.md` (PRD §8.5)
- [ ] Support: owner is sole contact (PRD §8.5)

## Test plan

- **Unit:** restore script's mapping of export JSON to INSERTs (AC-2).
- **Integration / API:** restore into local D1, then re-export and diff against the original (AC-2).
- **End-to-end:** manual rehearsals AC-1 and AC-3, recorded in the runbook.

## Technical notes

- `wrangler d1 time-travel restore <db> --timestamp=<iso>`; check current Wrangler docs at implementation time.
- The restore script must use parameterised statements like the app.

## Demo

1. Open `docs/RUNBOOK.md`; walk through the rehearsal log for Time Travel, export restore and rollback.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| PRD §8.1 Availability | full |
| PRD §8.1 Backups and restore | full |
| PRD §8.3 Monthly review | full |
| PRD §8.5 Rollback, runbook, support | full |
| Spec §7 backups, §10 rollback | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests (restore script) or are recorded in the runbook (rehearsals)
- [ ] Code reviewed and merged to the main branch
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
