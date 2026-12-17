# CQ-10: Download all my data

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | S |
| **Feature** | F-9 Download all my data (PRD §6) |
| **Depends on** | CQ-05, CQ-08 |
| **Blocks** | CQ-13 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **to download everything I've entered as one file**, so that **my data stays portable and I have a backup beyond D1's 7-day Time Travel window**.

## Context

CQ-05 and CQ-08 complete the wishlist and owned data. This slice adds a one-click JSON export of the signed-in user's categories, wishlist items and owned items (PRD F-9 note, A15). CQ-13 uses this file in the restore rehearsal.

## Scope

### In scope
- "Download my data" link (in a footer or settings menu on every page *(placement assumed)*).
- `GET /export.json` *(route assumed)* returning `Content-Disposition: attachment; filename="gear-tracker-YYYY-MM-DD.json"`.
- Body: `{ "version": 1, "exported_at", "user": { "email" }, "categories": [...], "wishlist_items": [...], "owned_items": [...] }` with every column in canonical units (grams, cents); `pros`/`cons`/`specs` as JSON arrays, not strings.

### Out of scope
- CSV owned-gear export for PackWizard → open question OQ-6; not planned unless the owner says so
- Importing the JSON back through the UI → not planned (restore is an ops procedure in CQ-13)

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Download link |
| API / interface | `+server.ts` GET handler for the export |
| Logic | Build export object; three user-scoped queries |
| Data | Read only |

## Acceptance criteria

- [ ] **AC-1:** Given the owner has 2 categories, 3 wishlist items and 4 owned items, when they click "Download my data", then the browser downloads `gear-tracker-<today>.json` containing exactly those 2 + 3 + 4 records with every field.
- [ ] **AC-2:** Given a wishlist item with price $199.00, weight 190 g and specs [{Membrane: Gore-Tex}], then the export has `"price_cents": 19900`, `"weight_g": 190`, `"specs": [{"key": "Membrane", "value": "Gore-Tex"}]`.
- [ ] **AC-3 (error):** Given user B also has data, when user A exports, then the file contains none of B's records.
- [ ] **AC-4 (error):** Given a request with no valid Access JWT, then the response is `401`.
- [ ] **AC-5:** Given a user with no data, then the export is valid JSON with empty arrays.

## Production readiness owned by this story

- [ ] Per-user isolation test for export (PRD §8.2)
- [ ] F-9 acceptance criteria pass (PRD §8.4)

## Test plan

- **Unit:** export shape builder, JSON column parsing (AC-2, AC-5).
- **Integration / API:** counts and fields (AC-1); user isolation (AC-3); `401` (AC-4).
- **End-to-end:** Playwright: click download, parse the file, check counts (AC-1).

## Technical notes

- A `version` field lets a future restore script handle format changes.
- Export size at 500 items is well under 1 MB; no streaming needed.

## Demo

1. Click "Download my data"; open the JSON; see the Rain shell category, both jackets and owned items.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-9 Download all my data | full |
| J-6 Download my data | full |
| OQ-4 (resolved → F-9) | full |
| NFR ownership and portability | full (export) |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
