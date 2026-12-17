# CQ-11: Preview a PackWizard import

| Field | Value |
|-------|-------|
| **Status** | Blocked |
| **Type** | Story |
| **Priority** | Must |
| **Size** | L |
| **Feature** | F-6 PackWizard import (PRD §6) |
| **Depends on** | CQ-08 |
| **Blocks** | CQ-12 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

> **Blocked on OQ-1:** build cannot start until a real PackWizard export is committed to `samples/packwizard-export.csv` (PRD §6 F-6 note). The folder is empty as of 2026-12-17. Set status to `Todo` once the file lands, and settle OQ-2 (PackWizard ID as match key) at the same time.

## User story

As the **Owner**, I want **to upload my PackWizard CSV and see what would be added, updated or skipped before anything changes**, so that **I can trust the import not to duplicate or damage my owned gear**.

## Context

CQ-08 provides owned items with a `match_key`. This slice is the first half of AD-8 (preview, then upsert): parse the CSV server-side, map columns and units, match against existing owned items, and show the diff. Nothing is written; CQ-12 commits it. Splitting here keeps each story demoable and testable on its own.

## Scope

### In scope
- `/owned/import` upload form; `POST /owned/import/preview` (multipart, ≤1 MB).
- Column mapping built from the committed sample; required columns at least name, category, weight (A1; final list from the sample).
- Unit conversion oz, lb, kg (and g) → integer grams, rounded to nearest gram *(rounding assumed)*; unknown or blank unit → `weight_g = null`.
- Match on `match_key` (normalised brand + name; or PackWizard ID if OQ-2 says so). Classification: **Add** (no match), **Update** (match, some field differs), **Skip** (match, identical).
- Duplicate rows in one file merged by match key with quantities summed (spec §9; confirm against sample).
- Malformed rows listed by line number with a message.
- Categories in the file that don't exist yet are listed as "will be created".
- Preview response `{adds[], updates[], skips[], errors[{line, message}], newCategories[]}` plus a token or payload for commit.
- Link to import from `/owned` empty state and header.

### Out of scope
- Writing anything → CQ-12
- Help text on how to export from PackWizard → CQ-12

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Upload form; preview page with Add/Update/Skip/Error groups and counts; "will create categories" list |
| API / interface | `POST /owned/import/preview` (see spec §8 Interfaces) |
| Logic | CSV parser (RFC 4180, quoted fields), column mapper, unit converter, row validator, in-file dedupe, diff against owned items |
| Data | Read only |
| Infra / config | `samples/packwizard-export.csv` committed (owner) |

## Acceptance criteria

- [ ] **AC-1:** Given `samples/packwizard-export.csv` and an empty closet, when uploaded, then every valid row is listed as Add with the right name, brand, category, weight in grams and quantity, and the count of Adds equals the number of valid unique rows in the sample.
- [ ] **AC-2:** Given an owned item "Patagonia Houdini Jacket" at 105 g and a file row for "patagonia  houdini jacket" at 3.7 oz, then the row is a Skip (3.7 oz rounds to 105 g, all other fields equal); given the same row at 4.0 oz instead, then it is an Update showing "105 g → 113 g".
- [ ] **AC-3:** Given weights "16 oz", "1 lb", "0.5 kg", "250 g" and "12 stone", then they become 454 g, 454 g, 500 g, 250 g and blank respectively.
- [ ] **AC-4 (error):** Given a CSV missing the weight column, or a non-CSV file, then the upload is rejected with "Missing required columns: weight" (or "Not a PackWizard CSV") and nothing else is shown.
- [ ] **AC-5 (error):** Given a file with a row at line 7 that has an empty name, then the preview lists "Line 7: name is required" under errors and the other rows are still classified.
- [ ] **AC-6 (error):** Given a 1.2 MB file, then the response is `413` *(status assumed)* with "File too large (max 1 MB)" and the file is not parsed.
- [ ] **AC-7:** Given the same item twice in one file with quantity 1 each, then the preview shows one Add with quantity 2.
- [ ] **AC-8:** Given a cell containing `=HYPERLINK("http://x")` or `<b>x</b>`, then it is shown as literal text.

## Production readiness owned by this story

- [ ] CSV uploads capped at 1 MB (test) and parsed server-side as plain text; no formula or HTML rendered unescaped (PRD §8.2)
- [ ] Unit tests: unit conversion, match-key normalisation, CSV parse and diff against `samples/packwizard-export.csv` (PRD §8.4)
- [ ] Edge case tests: malformed rows by line; mixed/blank weight units; duplicate rows in one file (PRD §8.4)
- [ ] Per-user isolation: preview diffs only against the signed-in user's items (PRD §8.2)

## Test plan

- **Unit:** parser on the sample and on crafted edge files; unit conversion table (AC-3); match-key normalisation (AC-2); in-file merge (AC-7).
- **Integration / API:** preview endpoint with sample (AC-1), missing columns (AC-4), bad row (AC-5), oversize (AC-6), isolation (user B's identical item doesn't make A's row a Skip).
- **End-to-end:** Playwright: upload sample, see preview counts; escaped cell content (AC-1, AC-8).

## Technical notes

- Follows AD-6 (grams) and AD-8 (preview before upsert, match on normalised brand + name).
- 1 oz = 28.3495 g; 1 lb = 453.592 g.
- AC-2 is written for brand + name; if OQ-2 adopts PackWizard IDs, update AC-2 before starting.
- Prefer a small, dependency-free parser or a well-known MIT library (no cost, R8 not triggered).
- Commit payload: either a signed token referencing the parsed rows or the full row list re-validated on commit *(choice left to CQ-12; assumed re-validation)*.

## Demo

1. Upload the real PackWizard export on `/owned/import`; see N Adds and any errors by line.
2. Upload a CSV without a weight column; see the rejection naming it.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-6 PackWizard import | partial: upload, parse, preview |
| FR-6 | partial (AC-1 – AC-5: preview, units, rejection, column mapping from sample) |
| J-4 steps 1–2 and unhappy paths | full |
| AD-8 | partial (preview) |
| OQ-1, OQ-2 | resolved here |
| PRD §8.2 CSV cap and plain-text parsing | full |
| PRD §8.4 CSV unit tests and import edge cases | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
