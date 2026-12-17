# CQ-07: Compare candidates side by side

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | M |
| **Feature** | F-4 Comparison view (PRD §6) |
| **Depends on** | CQ-05 |
| **Blocks** | CQ-14 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **to pick the Versalite and the Alpha SL and see every field side by side, with matching specs lined up**, so that **the trade-offs are plain and I can decide**.

## Context

CQ-05 stores every FR-4 field, including specs as key/value lists. This slice adds `/c/[categoryId]/compare`: select two or more rows and see them as columns, with specs merged by key so "Membrane" lines up across items. This is the view that drives the rain-shell decision (PRD §4 success metric).

## Scope

### In scope
- Select items on `/c/[categoryId]` (checkboxes) and a "Compare" button enabled at ≥2 selected.
- `/c/[categoryId]/compare?ids=a,b,...` showing one column per item, one row per field: name, brand, price, weight, packed size, volume, URL, status, rating, pros, cons, each merged spec key, notes.
- Specs merged by key, matching case-insensitively after trimming *(assumed)*; a missing value shows "—".
- Horizontal scroll on narrow screens with the field-label column pinned *(assumed per PRD §7)*.

### Out of scope
- Highlighting the best value per row (lightest, cheapest) → not planned *(could be a later Could)*
- Comparing across categories → not planned (FR-4 says "in one category")

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Row checkboxes + Compare button; compare page grid |
| API / interface | `load` for `/c/[categoryId]/compare` reading `ids` (see spec §8) |
| Logic | `mergeSpecs(items)` → ordered list of keys with per-item values |
| Data | Read only; query scoped by `user_id` and `category_id` |

## Acceptance criteria

- [ ] **AC-1:** Given Versalite (specs Membrane: Breeze-Dry, Pit zips: yes) and Alpha SL (specs Membrane: Gore-Tex, Hood: helmet-compatible), when the user compares them, then the spec rows are Membrane (Breeze-Dry | Gore-Tex), Pit zips (yes | —), Hood (— | helmet-compatible).
- [ ] **AC-2:** Given the same two items, then the compare view shows every FR-4 field for both, with weight as "190 g" and price as "$199.00".
- [ ] **AC-3:** Given only one item is selected, then the Compare button is disabled; given a URL with one id, then the page says "Pick at least two items to compare" with a link back.
- [ ] **AC-4 (error):** Given `ids` containing an item of user B, or an item from a different category, then the page responds `404`.
- [ ] **AC-5:** Given a 375 px viewport and 3 items, then the field labels stay visible while the item columns scroll horizontally.
- [ ] **AC-6:** Given spec keys "membrane" and "Membrane " on two items, then they merge into one row.

## Production readiness owned by this story

- [ ] Per-user isolation test for compare (PRD §8.2)

## Test plan

- **Unit:** `mergeSpecs` ordering, case/whitespace merge, missing values (AC-1, AC-6).
- **Integration / API:** compare `load` with foreign and cross-category ids → `404` (AC-4); one id → message (AC-3).
- **End-to-end:** Playwright desktop + 375 px: select two, compare, check spec rows and pinned labels (AC-1, AC-2, AC-5).

## Technical notes

- Merged key order: first appearance across items in the order they were selected *(assumed)*.
- Display label for a merged key uses its first-seen spelling.

## Demo

1. In "Rain shell", tick Versalite and Alpha SL, press Compare.
2. See every field side by side; Membrane lines up across both; on a phone, scroll the columns while labels stay put.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-4 Comparison view | full |
| FR-4 comparison criterion | full (AC-1, AC-2) |
| J-2 step 3 (compare) | full |
| PRD §7 comparison scrolls on narrow screens | full (AC-5) |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
