# CQ-03: Add a product row to a category

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | M |
| **Feature** | F-3 Wishlist rows and product details (core fields); F-8 Responsive web app (PRD §6) |
| **Depends on** | CQ-01 |
| **Blocks** | CQ-04, CQ-05, CQ-06 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **to add the Montbell Versalite and the Arc'teryx Alpha SL to "Rain shell" with their price and weight**, so that **my candidates are saved in one place I can reach from any device**.

## Context

CQ-01 gives a signed-in user an empty category section. This slice introduces the `wishlist_items` table and the add-row flow with the core comparison fields (name, brand, price, weight), shown as a table on desktop and cards on mobile. It also sets the shared form patterns every later form reuses: `422` inline errors, pending state, and keeping input on network failure.

## Scope

### In scope
- Migration adding `wishlist_items` with all spec §7 columns (so later stories need no schema change), `status` defaulting to `considering`, `category_id` FK `ON DELETE SET NULL`.
- Add-row form on `/c/[categoryId]` with name (required, ≤120), brand (≤60), price in USD (≥0 → cents), weight in grams (integer ≥0).
- Rows listed in creation order *(assumed until CQ-06 adds sorting)*: table on ≥768 px *(breakpoint assumed)*, cards below.
- Display: weight "190 g", price "$400.00".
- Shared form behaviour: pending state on submit; inputs not cleared until server confirms; on network failure input is kept and a Retry button shown.
- Stale/foreign item ids return `404` page.

### Out of scope
- Packed size, volume, URL, rating, pros/cons, specs, notes; edit and delete → CQ-05
- Status changes, sort, rejected styling → CQ-06
- Home-page summary counts → CQ-04

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Add-row form; responsive row list (table / cards) on `/c/[categoryId]`; empty state "Add your first product"; Retry affordance |
| API / interface | Form action `?/addItem` on `/c/[categoryId]`; `422` with field messages (see spec §8 Interfaces) |
| Logic | `validateWishlistItem` (shared, extended in CQ-05); dollars → cents conversion |
| Data | `migrations/0002_wishlist_items.sql` (see spec §7 Data model) |

## Acceptance criteria

- [ ] **AC-1:** Given the user is in "Rain shell", when they add name "Versalite Jacket", brand "Montbell", price "199.00", weight "190", then a row appears showing "Versalite Jacket · Montbell · $199.00 · 190 g", and it is still there after a reload.
- [ ] **AC-2:** Given the user enters weight "190", then the database stores `weight_g = 190`; given price "199.99", then `price_cents = 19999`.
- [ ] **AC-3 (error):** Given price "-5", or an empty name, or weight "abc", when the user submits, then the response is `422`, each bad field shows an inline error, the other inputs keep their values, and no row is saved.
- [ ] **AC-4 (error):** Given the network request fails while saving, then the form keeps everything the user typed and shows "Couldn't save. Retry"; pressing Retry once the network is back saves the row once.
- [ ] **AC-5:** Given a 375 px viewport, then rows render as cards and the add form is usable without horizontal scrolling; at 1280 px rows render as a table.
- [ ] **AC-6 (error):** Given user B's category id, when user A posts `?/addItem` to it, then the response is `404` and nothing is written.

## Production readiness owned by this story

- [ ] Edge case "network failure keeps input" has a test (PRD §8.4)
- [ ] Per-user isolation test for wishlist create (PRD §8.2)

## Test plan

- **Unit:** validation (name 0/1/120/121 chars, price −0.01/0/199.99, weight decimal/negative); dollars → cents (AC-2, AC-3).
- **Integration / API:** add + list round trip (AC-1, AC-2); `422` payload shape (AC-3); cross-user `404` (AC-6).
- **End-to-end:** Playwright desktop + 375 px: add Versalite and Alpha SL (AC-1, AC-5); offline toggle via route abort → input kept, Retry succeeds (AC-4).

## Technical notes

- Follows AD-6: integer grams and cents; parse money as a decimal string, never via float multiplication.
- Use SvelteKit progressive enhancement (`use:enhance`) so the pending/retry state works; without JS the form still posts.
- Server writes for a single action are atomic (spec §9).

## Demo

1. Open "Rain shell"; add the Versalite ($199, 190 g) and Alpha SL ($450, 300 g) *(example values)*.
2. Reload; both rows remain. Narrow the window to 375 px; rows become cards.
3. Enter price "-5"; see the inline error and nothing saved.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-3 Wishlist rows and product details | partial: add row, core fields, table/card layout |
| F-8 Responsive web app | partial: rows at 375 px and desktop |
| FR-3 | partial (AC-1, AC-5) |
| FR-4 | partial (AC-2, AC-3: weight/price storage, invalid values) |
| FR-8 | partial (AC-1 persistence, AC-5) |
| J-2 steps 2 | partial |
| Spec §9 network failure keeps input | full (AC-4) |
| PRD §8.4 edge case: network failure | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
