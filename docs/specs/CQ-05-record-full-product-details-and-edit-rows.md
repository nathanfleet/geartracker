# CQ-05: Record full product details, edit and delete rows

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | L |
| **Feature** | F-3 Wishlist rows and product details (PRD §6) |
| **Depends on** | CQ-03 |
| **Blocks** | CQ-07, CQ-10 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **to record packed size, link, rating, pros, cons, specs and notes for each candidate, and fix or remove a row later**, so that **everything I learn about a jacket lives with it, not in browser tabs**.

## Context

CQ-03 created rows with the core fields. This slice exposes every remaining FR-4 field, with validation, and adds editing and deleting. After it, the comparison view (CQ-07) and the export (CQ-10) have full data to show.

## Scope

### In scope
- Fields: packed_size (≤60), packed_volume_l (decimal ≥0), url (`http`/`https` only), rating (integer 1–5), pros and cons (lists of short text, add/remove entries), specs (list of key/value pairs), notes (≤5,000).
- Edit form for a row (all fields) and in-place edit of at least name, price, weight and rating *(which fields are inline is assumed)*.
- Delete a row after confirmation.
- URL rendered as a link opening in a new tab with `rel="noopener noreferrer"`.
- Row shows a compact summary on cards; full details in an expandable panel or detail view *(UX assumed)*.

### Out of scope
- Status field UI and sorting → CQ-06
- Side-by-side view → CQ-07
- Short-text limit for each pro/con and spec key/value: ≤120 chars, max 20 entries per list *(assumed; not in spec)*

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Full edit form with list editors for pros/cons/specs; inline edit; delete confirm; detail panel |
| API / interface | Actions `?/updateItem`, `?/deleteItem` on `/c/[categoryId]` (see spec §8) |
| Logic | Extend `validateWishlistItem`: URL scheme, rating range, list shapes, length caps |
| Data | Uses existing columns; `pros`, `cons`, `specs` stored as JSON (see spec §7) |

## Acceptance criteria

- [ ] **AC-1:** Given the Alpha SL row, when the user sets packed size "fits in fist", volume "0.6", URL "https://arcteryx.com/alpha-sl", rating 5, pros ["Very light"], cons ["Pricey"], specs [{Membrane: Gore-Tex}, {Pit zips: no}], notes "Try on in store", then after a reload every value is shown exactly as entered.
- [ ] **AC-2 (error):** Given rating "7", or URL "javascript:alert(1)", or URL "not a url", or volume "-1", or notes of 5,001 characters, when the user saves, then the response is `422`, the bad field shows an inline error, and the stored row is unchanged.
- [ ] **AC-3:** Given a row with URL "https://arcteryx.com/alpha-sl", then the link has `target="_blank"` and `rel="noopener noreferrer"`.
- [ ] **AC-4:** Given the Versalite row priced $199.00, when the user changes the price in place to "189" and confirms, then the row shows "$189.00" and `price_cents = 18900`.
- [ ] **AC-5:** Given a row, when the user deletes it, then a confirm dialog appears; on confirm the row is gone after reload; on cancel it stays.
- [ ] **AC-6 (error):** Given user B's item id, when user A posts update or delete for it, then the response is `404` and B's row is unchanged.
- [ ] **AC-7:** Given notes containing `<script>alert(1)</script>`, then the notes are displayed as literal text and no script runs.

## Production readiness owned by this story

- [ ] Product URLs open in a new tab with `noopener noreferrer`; only `http`/`https` accepted (PRD §8.2)
- [ ] Per-user isolation tests for wishlist update/delete (PRD §8.2)
- [ ] Unit tests for validation rules (PRD §8.4)

## Test plan

- **Unit:** every FR-4 validation rule at its boundaries; URL scheme allowlist (AC-2).
- **Integration / API:** full-field save round trip incl. JSON columns (AC-1); `422` leaves row unchanged (AC-2); price edit → cents (AC-4); cross-user `404` (AC-6).
- **End-to-end:** Playwright desktop + 375 px: fill every field, reload (AC-1); link attributes (AC-3); delete confirm/cancel (AC-5); script-in-notes renders as text (AC-7).

## Technical notes

- Follows AD-6 (cents) for price edits.
- Svelte escapes text by default; never use `{@html}` for user content.
- Specs with duplicate keys within one item are allowed and kept in order *(assumed)*; CQ-07 merges across items by key.

## Demo

1. Open the Alpha SL; fill every field; save; reload; everything is there.
2. Try rating 7 → inline error. Change Versalite price in place. Delete a test row with confirm.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-3 Wishlist rows and product details | partial: all FR-4 fields, edit, delete |
| FR-3 | partial (AC-4, AC-5: edit in place/form, delete with confirm) |
| FR-4 | partial (AC-1, AC-2: every field and its validation; comparison in CQ-07) |
| J-2 step 2 | full with CQ-03 |
| PRD §8.2 URL rule | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
