# CQ-12: Commit a PackWizard import

| Field | Value |
|-------|-------|
| **Status** | Blocked |
| **Type** | Story |
| **Priority** | Must |
| **Size** | M |
| **Feature** | F-6 PackWizard import (PRD §6) |
| **Depends on** | CQ-11 |
| **Blocks** | CQ-14 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

> **Blocked on OQ-1** through CQ-11 (needs `samples/packwizard-export.csv`). Set to `Todo` when CQ-11 starts.

## User story

As the **Owner**, I want **to confirm the import preview and have my PackWizard closet land in my owned gear, safely and repeatably**, so that **I can re-import whenever PackWizard changes without duplicates or lost edits**.

## Context

CQ-11 shows the Add/Update/Skip preview without writing. This slice completes AD-8: on confirm, create missing categories and write adds and updates in one D1 batch, never deleting anything. A second import of the same file must be all Skips. It also adds the user-facing help for the import. Completing it is release milestone M2 (PRD §10).

## Scope

### In scope
- "Import N items" confirm on the preview; `POST /owned/import/commit`.
- Re-validate the rows on commit and re-diff against current data *(assumed: protects against stale previews)*.
- In one D1 batch: create missing categories (by `name_key`, reusing existing ones), insert Adds with `source = import`, update Updates (fields from the file only; `source` of updated items unchanged *(assumed)*).
- Rows with errors are excluded; the user can commit the valid rows only.
- Never delete owned items missing from the file.
- Result summary: "12 added, 3 updated, 40 unchanged".
- Help on `/owned/import` (and/or README): how to export from PackWizard, what Add/Update/Skip mean.

### Out of scope
- Undoing an import → not planned (D1 Time Travel covers mistakes; runbook in CQ-13)

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Confirm button with counts; result summary; help text |
| API / interface | `POST /owned/import/commit` (see spec §8 Interfaces) |
| Logic | Commit builder producing one batch; category resolution by `name_key` |
| Data | Writes `categories`, `owned_items` (see spec §7) |

## Acceptance criteria

- [ ] **AC-1:** Given an empty closet and the sample file previewed as N Adds across K new categories, when the user confirms, then N owned items with `source = import` and K categories exist, and `/owned` shows them grouped with totals.
- [ ] **AC-2:** Given the same file is imported a second time, then the preview shows 0 Adds, 0 Updates and N Skips, and confirming changes nothing.
- [ ] **AC-3:** Given the user owns "Houdini Jacket" (manual) that is not in the file, when they import, then the Houdini is still there afterwards.
- [ ] **AC-4:** Given a file category "rain shell" and an existing category "Rain shell", then the imported item lands in the existing "Rain shell" and no new category is created.
- [ ] **AC-5 (error):** Given a forced failure on the last statement of the batch, then no categories or owned items from that import are written.
- [ ] **AC-6 (error):** Given a preview with 2 error rows and 10 valid rows, when the user confirms, then only the 10 valid rows are written and the summary says "2 rows skipped due to errors".
- [ ] **AC-7:** Given `/owned/import`, then help text explains how to export from PackWizard and what Add, Update and Skip mean.

## Production readiness owned by this story

- [ ] Import commit is a single D1 batch; a test forces a mid-write failure and confirms no partial data (PRD §8.1)
- [ ] Integration tests: import idempotency (second import = all Skips) and import never deletes (PRD §8.4)
- [ ] Per-user isolation: commit writes only to the signed-in user (PRD §8.2)
- [ ] In-app or README help for the PackWizard import (PRD §8.6)

## Test plan

- **Unit:** commit builder output for adds/updates/new categories (AC-1, AC-4).
- **Integration / API:** commit sample (AC-1); re-import idempotency (AC-2); never deletes (AC-3); category reuse (AC-4); forced batch failure (AC-5); error rows excluded (AC-6); cross-user isolation.
- **End-to-end:** Playwright: upload sample, confirm, see `/owned`; re-upload → all Skips (AC-1, AC-2, AC-7).

## Technical notes

- Follows AD-8 (preview-then-upsert, never delete) and AD-7 (shared category list).
- D1 batch size: a few hundred statements fits in one batch at this scale; verify with the 500-item sample in CQ-14.

## Demo

1. Import the real PackWizard export; see "N added".
2. Import it again; preview is all Skips. Manual items untouched.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-6 PackWizard import | partial: commit, idempotency, help (preview in CQ-11) |
| FR-6 | full with CQ-11 (AC-1 – AC-3) |
| J-4 step 3 | full |
| AD-8 | full with CQ-11 |
| PRD §8.1 atomicity (import) | full |
| PRD §8.4 import idempotency / never deletes | full |
| PRD §8.6 import help | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
