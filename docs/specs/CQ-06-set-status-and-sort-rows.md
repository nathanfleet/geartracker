# CQ-06: Set a status on each candidate and sort the rows

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | S |
| **Feature** | F-3 Wishlist rows and product details (PRD §6) |
| **Depends on** | CQ-03 |
| **Blocks** | CQ-09 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **to mark a candidate as top pick or rejected and sort the rows by weight, price, rating or status**, so that **the best options rise to the top and the dead ends fade out**.

## Context

CQ-03 lists rows in creation order. This slice adds the user-settable statuses (`considering`, `top_pick`, `rejected`), the default order (status, then rating) and user sorting, and shows the top pick on the home summary. The `bought` status is set only by CQ-09.

## Scope

### In scope
- Status control on each row: `considering` (default), `top_pick`, `rejected`.
- Default order: `top_pick` first, then `considering`, then `rejected` *(order of the last two assumed)*, then rating descending (unrated last), then name.
- Sort control: weight, price, rating, status; ascending/descending toggle *(assumed)*; blanks sort last. Sort choice kept in the URL query (`?sort=weight`) *(assumed)*.
- Rejected rows visually de-emphasised (reduced opacity plus a "Rejected" label, so it isn't colour alone).
- Home summary shows each category's top pick name(s).

### Out of scope
- `bought` status and its link → CQ-09
- Comparison view → CQ-07

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | Status select per row; sort control; rejected styling; top pick on `/` |
| API / interface | `?/updateItem` accepts `status` (not `bought`); `load` reads `sort` query param |
| Logic | Sort comparator (shared by table and cards) |
| Data | Uses existing `status` column with CHECK constraint |

## Acceptance criteria

- [ ] **AC-1:** Given Versalite (considering, rating 4) and Alpha SL (considering, rating 5), when the user sets Versalite to `top_pick`, then Versalite is listed first, and `/` shows "Top pick: Versalite Jacket" for "Rain shell".
- [ ] **AC-2:** Given three rows weighing 300 g, 190 g and blank, when the user sorts by weight ascending, then the order is 190 g, 300 g, blank.
- [ ] **AC-3:** Given rows priced $450, $199 and $299, when sorted by price ascending, then the order is $199, $299, $450; with rating and status sorting likewise ordering correctly.
- [ ] **AC-4:** Given a row set to `rejected`, then it shows a "Rejected" label and reduced emphasis, and still meets 4.5:1 text contrast.
- [ ] **AC-5 (error):** Given a crafted request setting status `bought` or `winner`, then the response is `422` and the status is unchanged.
- [ ] **AC-6:** Given a 375 px viewport, then the status control and sort control are usable and the card order matches the table order.

## Test plan

- **Unit:** sort comparator for each key incl. blanks and ties; default order (AC-1 – AC-3).
- **Integration / API:** status update persists; `bought`/unknown → `422` (AC-5).
- **End-to-end:** Playwright desktop + 375 px: set top pick, sort by weight and price, rejected styling (AC-1, AC-2, AC-4, AC-6).

## Technical notes

- Sorting on the server in `load` keeps table and card views identical and works without JS.
- Contrast of de-emphasised text must still pass WCAG AA (PRD §7).

## Demo

1. Set Versalite to Top pick; it jumps to the top; home shows it as top pick.
2. Sort by weight, then price. Reject a third test row; it fades with a "Rejected" label.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-3 Wishlist rows and product details | partial: status, sort, de-emphasis |
| FR-3 | partial (AC-1 – AC-4: sort, default order, rejected styling) |
| FR-4 status field | partial (AC-5; `bought` in CQ-09) |
| J-2 step 3 (top pick, sort) | full |
| Spec §8 `/` summary: top pick | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
