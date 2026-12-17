# CQ-14: Verify launch readiness and go live

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Enabler |
| **Priority** | Must |
| **Size** | M |
| **Feature** | PRD §8 production readiness (performance, load, accessibility, release checks); GA (PRD §10) |
| **Depends on** | CQ-02, CQ-04, CQ-07, CQ-09, CQ-12, CQ-13 |
| **Blocks** | none |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **proof that the finished app is fast, accessible, private and free at launch scale before I invite my brother**, so that **GA happens on evidence, not hope**.

## Context

This is an Enabler: performance, load and accessibility checks measure the whole app and can only run once every v1 feature exists. Each feature story already owns its own isolation, atomicity and edge-case tests; this story runs the cross-cutting checks, ticks the PRD §8 go/no-go list, and onboards the brother.

## Scope

### In scope
- Seed script: 2 users × 500 items (wishlist + owned) into local D1; run the full E2E suite against it.
- Lighthouse mobile (Moto G-class, Slow 4G) against production for `/` and `/c/[categoryId]`.
- p95 latency from Workers analytics over ≥100 production requests.
- axe (via Playwright) on all five UI routes; a keyboard-only pass through every flow.
- Final isolation sweep: one integration test per route family proving user A can't read, update, delete, compare, export or import against user B's data.
- `npm audit` (no high/critical), SQL-parameterisation check green, Dependabot alerts reviewed.
- Free-tier/billing check: only Workers/Pages, D1, Zero Trust; $0.
- Spec and PRD updated for any R8-approved departures.
- Go/no-go: tick every PRD §8 item; brother told the URL and signs in successfully.

### Out of scope
- Fixing issues found → new stories or reopened ones (record in backlog)
- Post-GA success metric check (within 30 days) → owner, not a story

## Slice through the stack

| Layer | Change |
|-------|--------|
| Data | `scripts/seed-load.*` for 500 items per user *(assumed)* |
| Infra / config | Lighthouse and axe runs; optional GitHub Actions job for axe |
| Docs | GA checklist (in this file or `docs/RUNBOOK.md`) |

## Acceptance criteria

- [ ] **AC-1:** Given a local D1 seeded with 2 users × 500 items, when the E2E suite runs, then all tests pass and the per-day row reads/writes estimated from the run are far under D1 free limits (5M reads, 100k writes).
- [ ] **AC-2:** Given production, when Lighthouse mobile (Slow 4G, Moto G-class) runs on `/` and `/c/[categoryId]` with 50 items, then Time to Interactive is < 2 s on both.
- [ ] **AC-3:** Given ≥100 production requests to server routes, then Workers analytics shows p95 < 300 ms.
- [ ] **AC-4:** Given axe runs on `/`, `/c/[id]`, `/c/[id]/compare`, `/owned` and `/owned/import`, then there are no serious or critical violations; and every flow (create category, add row, compare, mark bought, owned CRUD, import, export) is completed by keyboard alone with visible focus.
- [ ] **AC-5 (error):** Given users A and B with data, then a test per route family (categories, wishlist, compare, owned, bought, export, import) proves A gets `404` (or no data) for every B id.
- [ ] **AC-6:** Given the release commit, then `npm audit` reports no high/critical issues, the SQL check passes, and the Cloudflare billing page shows $0 with no paid products.
- [ ] **AC-7:** Given every PRD §8 item ticked, when the brother opens the URL and signs in with his Google account, then he sees his own empty home page.

## Production readiness owned by this story

- [ ] Page performance < 2 s (PRD §8.1)
- [ ] API latency p95 < 300 ms (PRD §8.1)
- [ ] Load: 2 users × 500 items within D1 free limits (PRD §8.1)
- [ ] Final user-isolation sweep across all routes (PRD §8.2)
- [ ] `npm audit` clean at release; all SQL parameterised (PRD §8.2)
- [ ] Every FR-1–FR-8 and F-9 acceptance criterion passes (PRD §8.4)
- [ ] Accessibility: axe on all five routes + keyboard-only pass (PRD §8.4)
- [ ] Cost: $0, free products only (PRD §8.5)
- [ ] Spec and PRD updated for R8-approved departures (PRD §8.6)

## Test plan

- **Unit:** none.
- **Integration / API:** isolation sweep (AC-5); load seed + suite (AC-1).
- **End-to-end:** axe per route (AC-4); Lighthouse (AC-2); manual keyboard pass and brother sign-in (AC-4, AC-7).

## Technical notes

- Lighthouse TTI is deprecated in newer versions; use "Interactive"/TBT + LCP as the proxy and record which metric was used *(assumed)*.
- Run Lighthouse against production behind Access using a service token or a signed-in Chrome profile *(assumed)*.

## Demo

1. Show the seeded 500-item run passing, the Lighthouse and axe reports, and the analytics p95.
2. Brother signs in on his phone and sees an empty home page.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| PRD §8.1 Page performance, API latency, Load | full |
| PRD §8.2 isolation (final sweep), npm audit, SQL check | full |
| PRD §8.4 all ACs pass, accessibility | full |
| PRD §8.5 Cost | full (release check) |
| PRD §8.6 spec/PRD updated | full |
| PRD §10 GA milestone | full |
| F-8 Responsive web app | partial: confirms every flow at 375 px via E2E suite |

## Definition of done

- [ ] All acceptance criteria pass (automated where possible, results recorded otherwise)
- [ ] Code reviewed and merged to the main branch
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
