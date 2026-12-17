# CQ-09: Mark a wishlist item as bought, with undo

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | M |
| **Feature** | F-7 Mark as bought (PRD §6) |
| **Depends on** | CQ-06, CQ-08 |
| **Blocks** | CQ-14 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **to mark the rain shell I chose as bought, with what I paid and when**, so that **it moves into my owned gear in one step and my research shows how it ended**.

## Context

CQ-06 provides statuses and CQ-08 the owned-items table. This slice links them: one atomic write creates the owned item (source `bought`) and sets the wishlist item to `bought` with a link both ways. It also handles undo and clearing the link when the owned item is deleted. Completing it lets the owner finish the PRD §4 success metric, so this story also owns the main rain-shell E2E journey.

## Scope

### In scope
- "Mark as bought" on a wishlist row → dialog with price paid (pre-filled from listed price) and purchase date (default today, user's local date).
- `POST /wishlist/[id]/bought` with `{price_paid_cents, purchase_date}`: in one D1 batch create an owned item (same category, name, brand, weight, url; quantity 1; source `bought`) and set the wishlist item `status = bought`, `owned_item_id`.
- Bought rows show a "Bought" label linking to the owned item; the owned item shows "From wishlist" *(assumed)*.
- Undo: changing a bought row's status back to `considering`/`top_pick`/`rejected` asks "Also delete the owned item?" → Yes deletes it; No keeps it and clears the link.
- Deleting an owned item clears any `wishlist_items.owned_item_id` pointing to it (wishlist status stays `bought` *(assumed)*).

### Out of scope
- Bulk mark-as-bought → not planned
- Changing quantity at purchase time → not planned (quantity 1; editable afterwards in CQ-08)

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Mark-as-bought dialog; Bought label + link; undo confirm dialog |
| API / interface | `POST /wishlist/[id]/bought`; `?/updateItem` handles undo with `deleteOwned` flag (see spec §8) |
| Logic | `markAsBought`, `undoBought` as single D1 batches; owned-delete clears link in same batch |
| Data | Uses `wishlist_items.owned_item_id`, `owned_items.source` |

## Acceptance criteria

- [ ] **AC-1:** Given Alpha SL in "Rain shell" listed at $450.00, when the user picks "Mark as bought", the dialog shows price paid "450.00" and today's date; on confirm with "425.00" and 2026-12-20, then an owned item "Alpha SL Jacket" exists in "Rain shell" with `source = bought`, `price_paid_cents = 42500`, `purchase_date = 2026-12-20`, and the wishlist row shows "Bought" linking to it.
- [ ] **AC-2:** Given the purchase above, then `/owned` lists the Alpha SL under "Rain shell" and the Rain shell section's Owned block shows it.
- [ ] **AC-3 (error):** Given a forced failure on the second statement of the batch, then neither the owned item nor the status change is saved.
- [ ] **AC-4:** Given a bought row, when the user sets its status to `considering` and answers "Yes, delete it", then the owned item is deleted and the row is `considering` with no link; answering "No, keep it" keeps the owned item and clears the link.
- [ ] **AC-5:** Given a bought row linked to an owned item, when the user deletes that owned item on `/owned`, then the wishlist row no longer links to anything and the page does not error.
- [ ] **AC-6 (error):** Given price paid "-1" or a malformed date, then the response is `422` and nothing is written; given user B's wishlist id, then the response is `404`.

## Production readiness owned by this story

- [ ] Mark-as-bought is a single D1 batch; an integration test forces a mid-write failure and confirms no partial data (PRD §8.1)
- [ ] Integration test for the mark-as-bought transaction and undo (PRD §8.4)
- [ ] End-to-end at desktop and 375 px: create "Rain shell", add Versalite and Alpha SL, compare, mark one as bought, see it under Owned (PRD §8.4)

## Test plan

- **Unit:** pre-fill logic (listed price → price paid; blank price → empty) (AC-1).
- **Integration / API:** happy path (AC-1); forced batch failure → no partial data (AC-3); undo both branches (AC-4); owned delete clears link (AC-5); validation and cross-user (AC-6).
- **End-to-end:** the full PRD §8.4 rain-shell journey at desktop and 375 px (AC-1, AC-2, plus CQ-03/CQ-07 flows).

## Technical notes

- D1 `batch()` runs statements in one transaction; generate the owned item's UUID in the app so both statements can reference it.
- Follows AD-6 for price paid. Purchase date stored as `YYYY-MM-DD`.

## Demo

1. In "Rain shell", mark the Alpha SL as bought at $425; it shows "Bought".
2. Open `/owned`: it's there under Rain shell. Set the status back, choose "Yes, delete it"; the owned item disappears.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-7 Mark as bought | full |
| FR-7 | full (AC-1, AC-4) |
| FR-3 bought rows link to owned item | full (AC-1) |
| J-3 Mark the winner as bought | full |
| J-5 unhappy path (delete owned clears link) | full (AC-5) |
| PRD §8.1 atomicity (mark-as-bought) | full |
| PRD §8.4 E2E rain-shell journey | full |
| PRD §4 success metric | enables |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
