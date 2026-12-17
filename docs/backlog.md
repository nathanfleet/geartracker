# Backlog

**Produced by:** to-issues · **Last updated:** 2026-12-17

**Sources:**
- `docs/PRD.md` (with `docs/REQUIREMENTS-grilled.md`) → CQ-01–CQ-14 (2026-12-17)

**Statuses:** `Todo` · `In progress` · `Blocked` · `Done` · `Dropped` (IDs are never reused or renumbered)

## Stories

| ID | Title | Type | Feature | Priority | Size | Status | Depends on | Blocks | Spec |
|----|-------|------|---------|----------|------|--------|------------|--------|------|
| CQ-01 | Sign in and create my first category (walking skeleton) | Story | F-1, F-2, F-8 | Must | L | In progress | none | CQ-02, CQ-03, CQ-08 | [CQ-01](specs/CQ-01-walking-skeleton-sign-in-and-create-a-category.md) |
| CQ-02 | Reject forged, expired and dev-header sign-ins | Story | F-1 | Must | S | Todo | CQ-01 | CQ-14 | [CQ-02](specs/CQ-02-reject-forged-expired-and-dev-header-sign-ins.md) |
| CQ-03 | Add a product row to a category | Story | F-3, F-8 | Must | M | Todo | CQ-01 | CQ-04, CQ-05, CQ-06 | [CQ-03](specs/CQ-03-add-a-product-row-to-a-category.md) |
| CQ-04 | Rename, de-duplicate and delete categories | Story | F-2 | Must | M | Todo | CQ-03 | CQ-14 | [CQ-04](specs/CQ-04-rename-deduplicate-and-delete-categories.md) |
| CQ-05 | Record full product details, edit and delete rows | Story | F-3 | Must | L | Todo | CQ-03 | CQ-07, CQ-10 | [CQ-05](specs/CQ-05-record-full-product-details-and-edit-rows.md) |
| CQ-06 | Set a status on each candidate and sort the rows | Story | F-3 | Must | S | Todo | CQ-03 | CQ-09 | [CQ-06](specs/CQ-06-set-status-and-sort-rows.md) |
| CQ-07 | Compare candidates side by side | Story | F-4 | Must | M | Todo | CQ-05 | CQ-14 | [CQ-07](specs/CQ-07-compare-candidates-side-by-side.md) |
| CQ-08 | Track owned gear by hand | Story | F-5 | Must | L | Todo | CQ-01 | CQ-09, CQ-10, CQ-11 | [CQ-08](specs/CQ-08-track-owned-gear-by-hand.md) |
| CQ-09 | Mark a wishlist item as bought, with undo | Story | F-7 | Must | M | Todo | CQ-06, CQ-08 | CQ-14 | [CQ-09](specs/CQ-09-mark-a-wishlist-item-as-bought.md) |
| CQ-10 | Download all my data | Story | F-9 | Must | S | Todo | CQ-05, CQ-08 | CQ-13 | [CQ-10](specs/CQ-10-download-all-my-data.md) |
| CQ-11 | Preview a PackWizard import | Story | F-6 | Must | L | Blocked | CQ-08 | CQ-12 | [CQ-11](specs/CQ-11-preview-a-packwizard-import.md) |
| CQ-12 | Commit a PackWizard import | Story | F-6 | Must | M | Blocked | CQ-11 | CQ-14 | [CQ-12](specs/CQ-12-commit-a-packwizard-import.md) |
| CQ-13 | Rehearse recovery and write the runbook | Enabler | PRD §8 | Must | M | Todo | CQ-10 | CQ-14 | [CQ-13](specs/CQ-13-rehearse-recovery-and-write-the-runbook.md) |
| CQ-14 | Verify launch readiness and go live | Enabler | PRD §8, GA | Must | M | Todo | CQ-02, CQ-04, CQ-07, CQ-09, CQ-12, CQ-13 | none | [CQ-14](specs/CQ-14-verify-launch-readiness-and-go-live.md) |

**Blocked:** CQ-11 and CQ-12 wait on OQ-1, a real PackWizard export committed to `samples/packwizard-export.csv` (PRD §6 F-6 note). This is on GA's critical path; request it now.

## Build order

Stories in the same wave can be built in parallel.

1. **Wave 1:** CQ-01
2. **Wave 2:** CQ-02, CQ-03, CQ-08
3. **Wave 3:** CQ-04, CQ-05, CQ-06, CQ-11 *(blocked on OQ-1)*
4. **Wave 4:** CQ-07, CQ-09, CQ-10, CQ-12 *(blocked on OQ-1)*
5. **Wave 5:** CQ-13
6. **Wave 6:** CQ-14

Longest chain: 6 waves (e.g. CQ-01 → CQ-03 → CQ-05 → CQ-10 → CQ-13 → CQ-14). Next free ID: CQ-15.

Release mapping (PRD §10): M0 = CQ-01, CQ-02 · M1 Alpha = CQ-03–CQ-10 · M2 Import = CQ-11, CQ-12 · GA = CQ-13, CQ-14.

## Dependency graph

Node IDs drop the hyphen (CQ01) because Mermaid can misread "-" as part of an arrow; the label keeps the real ID.

```mermaid
graph LR
  CQ01["CQ-01"]
  CQ02["CQ-02"]
  CQ03["CQ-03"]
  CQ04["CQ-04"]
  CQ05["CQ-05"]
  CQ06["CQ-06"]
  CQ07["CQ-07"]
  CQ08["CQ-08"]
  CQ09["CQ-09"]
  CQ10["CQ-10"]
  CQ11["CQ-11"]
  CQ12["CQ-12"]
  CQ13["CQ-13"]
  CQ14["CQ-14"]
  CQ01 --> CQ02
  CQ01 --> CQ03
  CQ03 --> CQ04
  CQ03 --> CQ05
  CQ03 --> CQ06
  CQ05 --> CQ07
  CQ01 --> CQ08
  CQ06 --> CQ09
  CQ08 --> CQ09
  CQ05 --> CQ10
  CQ08 --> CQ10
  CQ08 --> CQ11
  CQ11 --> CQ12
  CQ10 --> CQ13
  CQ02 --> CQ14
  CQ04 --> CQ14
  CQ07 --> CQ14
  CQ09 --> CQ14
  CQ12 --> CQ14
  CQ13 --> CQ14
```

## Not yet sliced

| Item | Why not yet | When |
|------|-------------|------|
| F-10 Automatic product suggestions | Release: later, Won't (v1) (PRD §6, AD-5) | after v1, owner decision on OQ-3 |
| OQ-6 CSV owned-gear export (for PackWizard) | Open question; v1 export is JSON only (CQ-10) | if the owner answers yes before M1 |
| PRD §4 success metric check (rain-shell decision in the app) | Owner check within 30 days of GA, not build work | post-GA |
