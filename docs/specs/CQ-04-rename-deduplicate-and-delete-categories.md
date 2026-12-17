# CQ-04: Rename, de-duplicate and delete categories

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | M |
| **Feature** | F-2 Categories (PRD §6) |
| **Depends on** | CQ-03 |
| **Blocks** | CQ-14 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **to rename or delete a category without ever losing the products in it, and never end up with "Rain shell" twice**, so that **my category list stays tidy as my research changes**.

## Context

CQ-01 creates categories and CQ-03 puts wishlist rows in them. This slice completes FR-2: case/whitespace-insensitive reuse made visible to the user, rename, delete-to-Uncategorised with confirmation, and the home-page summary (wishlist count per category). The "Uncategorised" bucket introduced here is reused by owned gear (CQ-08) and import (CQ-12).

## Scope

### In scope
- Create "rain shell" when "Rain shell" exists → navigates to / highlights the existing one, with a note "Already exists" *(UX assumed)*.
- Rename (1–60 chars; renaming to another existing name_key is rejected with `422`).
- Delete: empty category deletes after a simple confirm; non-empty category confirm says "N items will move to Uncategorised"; items get `category_id = NULL`.
- "Uncategorised" pseudo-section on `/` and at a fixed route `/c/uncategorised` *(route assumed)*, shown only when it has items.
- Home-page summary per category: wishlist item count.

### Out of scope
- Owned count and top pick in the home summary → CQ-08, CQ-06
- Owned items moving to Uncategorised on delete → CQ-08 (same FK rule, tested there)
- Category reordering (`sort_order` UI) → not planned for v1 *(assumed; not in FR-2)*

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Rename (inline or dialog), delete with confirm dialog, "already exists" note, Uncategorised section, counts on `/` |
| API / interface | Actions `?/renameCategory`, `?/deleteCategory`; create action returns existing id on duplicate (see spec §8) |
| Logic | Duplicate check on `name_key`; delete in one D1 batch (null items, delete category) |
| Data | Uses `ON DELETE SET NULL` from CQ-03; no new tables |

## Acceptance criteria

- [ ] **AC-1:** Given "Rain shell" exists, when the user creates " rain SHELL ", then no new category is created, the user lands on the existing "Rain shell", and the category count on `/` is unchanged.
- [ ] **AC-2:** Given "Rain shell", when the user renames it to "Rain jackets", then `/` and `/c/[id]` show "Rain jackets" and its rows are unchanged.
- [ ] **AC-3 (error):** Given "Rain shell" and "Puffy" exist, when the user renames "Puffy" to "rain shell", then the response is `422` with "A category with this name already exists" and nothing changes.
- [ ] **AC-4:** Given "Rain shell" holds 2 wishlist items, when the user deletes it, then a confirm dialog says "2 items will move to Uncategorised"; on confirm the category is gone and both items appear under "Uncategorised"; on cancel nothing changes.
- [ ] **AC-5:** Given categories "Rain shell" (2 items) and "Puffy" (0 items), then `/` shows "Rain shell · 2" and "Puffy · 0".
- [ ] **AC-6 (error):** Given a stale link to a deleted category, when the user opens it, then they see the `404` page with a link home.
- [ ] **AC-7 (error):** Given user B's category id, when user A tries to rename or delete it, then the response is `404` and B's category is unchanged.

## Production readiness owned by this story

- [ ] Edge case tests: case/whitespace duplicate categories; stale link → `404` (PRD §8.4)
- [ ] Destructive actions confirm (PRD §7)

## Test plan

- **Unit:** `name_key` equality for case/whitespace variants (AC-1, AC-3).
- **Integration / API:** duplicate create returns existing id (AC-1); rename conflict `422` (AC-3); delete moves items to NULL category in one batch (AC-4); cross-user `404` (AC-7).
- **End-to-end:** Playwright desktop + 375 px: rename, delete with confirm/cancel, items under Uncategorised (AC-2, AC-4, AC-5, AC-6).

## Technical notes

- Follows AD-7: one category list shared by wishlist and owned items.
- Spec §7 deletion rule: deleting a category sets `category_id` to NULL on its items.
- Renaming to a different case of the same name ("rain shell" → "Rain Shell") is allowed: same `name_key`, same row *(assumed)*.

## Demo

1. Create "rain shell" while "Rain shell" exists → taken to the existing one.
2. Rename to "Rain jackets"; delete it; confirm; its two products now show under Uncategorised.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-2 Categories | partial: dedupe, rename, delete → Uncategorised, summary counts (create in CQ-01) |
| FR-2 | full with CQ-01 (AC-1 – AC-4) |
| J-2 unhappy path (duplicate category) | full |
| J-5 unhappy path (delete category → Uncategorised) | partial: wishlist items (owned in CQ-08) |
| Spec §9 duplicate names, stale links | full |
| PRD §8.4 edge cases (duplicates, stale links) | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
