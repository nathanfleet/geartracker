# CQ-08: Track owned gear by hand

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | L |
| **Feature** | F-5 Owned gear (PRD §6) |
| **Depends on** | CQ-01 |
| **Blocks** | CQ-09, CQ-10, CQ-11 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Brother**, I want **to list the gear I already own, grouped by category with counts and total weights, and see it inside each category section**, so that **I know what I have before I buy more**.

## Context

CQ-01 provides categories and the category section page. This slice adds the `owned_items` table, the `/owned` area with manual add/edit/delete and totals, and an "Owned" block inside `/c/[categoryId]` so a user sees what they have next to what they are hunting (AD-7). Mark-as-bought (CQ-09) and import (CQ-11/12) both write into this table.

## Scope

### In scope
- Migration adding `owned_items` with all spec §7 columns, `match_key` indexed per user, `category_id` FK `ON DELETE SET NULL`.
- `/owned`: items grouped by category (Uncategorised last), each group showing item count and total weight Σ(weight_g × quantity), plus an overall total.
- Add/edit/delete owned items: name (required, ≤120), brand (≤60), category (pick existing, or none), weight_g (integer ≥0), quantity (integer ≥1, default 1), price paid (USD → cents), purchase_date (ISO date, not in the future *(assumed)*), url (`http`/`https`), notes (≤5,000). `source = manual`.
- `match_key` computed on save: normalised brand + name (lower-case, trimmed, inner whitespace collapsed *(normalisation details assumed; confirmed in CQ-11)*).
- "Owned" block in `/c/[categoryId]` listing owned items in that category.
- Home summary adds owned count per category.
- Empty state on `/owned`: prompts to add an item (import link added in CQ-11).
- Deleting a category moves its owned items to Uncategorised (same rule as CQ-04).

### Out of scope
- Clearing a wishlist item's link when its owned item is deleted → CQ-09 (the link is created there)
- Import → CQ-11, CQ-12

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | `/owned` page with groups and totals; add/edit form; delete confirm; Owned block on `/c/[categoryId]`; owned count on `/` |
| API / interface | Actions `?/addOwned`, `?/updateOwned`, `?/deleteOwned` on `/owned` (see spec §8) |
| Logic | `validateOwnedItem`; `matchKey(brand, name)`; totals calculation |
| Data | `migrations/0003_owned_items.sql` (see spec §7 Data model) |

## Acceptance criteria

- [ ] **AC-1:** Given the user adds "Houdini Jacket" by "Patagonia", 105 g, quantity 1, category "Wind shell", then it appears under "Wind shell" on `/owned` with source `manual` and is still there after reload.
- [ ] **AC-2:** Given "Sleep" holds a 900 g quilt (qty 1) and 30 g stakes (qty 4), and "Wind shell" holds a 105 g jacket, then `/owned` shows Sleep: 2 items, 1,020 g; Wind shell: 1 item, 105 g; overall 3 items, 1,125 g. Items with blank weight count as 0 g and the group shows "(1 without weight)" *(assumed)*.
- [ ] **AC-3:** Given "Rain shell" has two wishlist items and one owned item "Torrentshell 3L", when the user opens `/c/[rain-shell-id]`, then the Owned block lists "Torrentshell 3L".
- [ ] **AC-4 (error):** Given quantity "0", weight "-1", empty name or URL "ftp://x", when the user saves, then the response is `422` with inline errors and nothing is saved.
- [ ] **AC-5:** Given an owned item, when the user edits its weight to 110 g, then the group total updates; when they delete it after confirming, it disappears from `/owned` and the category section.
- [ ] **AC-6:** Given "Wind shell" holds an owned item, when the user deletes the category and confirms, then the item appears under "Uncategorised" on `/owned`.
- [ ] **AC-7 (error):** Given user B's owned item id, when user A edits or deletes it, then the response is `404` and B's item is unchanged; A's `/owned` never lists B's items.

## Production readiness owned by this story

- [ ] Per-user isolation tests for owned items (PRD §8.2)

## Test plan

- **Unit:** totals (Σ weight × quantity, blanks); `matchKey` normalisation; owned validation (AC-2, AC-4).
- **Integration / API:** CRUD round trip incl. `source = manual` and `match_key` (AC-1, AC-5); category delete → NULL (AC-6); cross-user `404` (AC-7).
- **End-to-end:** Playwright desktop + 375 px: add, edit, delete owned items; Owned block in category section (AC-1, AC-3, AC-5).

## Technical notes

- Follows AD-6 (grams, cents) and AD-7 (shared category list).
- Weight display uses thousands separators ("1,020 g") *(assumed)*.

## Demo

1. On `/owned`, add a Houdini (105 g) under "Wind shell" and a quilt + 4 stakes under "Sleep"; see per-group and overall totals.
2. Add an owned item to "Rain shell"; open the Rain shell section; see it next to the candidates.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-5 Owned gear | full |
| FR-5 | full (AC-1 – AC-3, AC-5) |
| FR-2 delete → Uncategorised (owned items) | partial (AC-6) |
| J-5 Manage owned gear | full except wishlist link clearing (CQ-09) |
| AD-7 | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
