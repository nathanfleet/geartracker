# Gear Tracker: Product Requirements Document

**Status:** Draft PRD (produced by to-prd from `REQUIREMENTS-grilled.md`)
**Source spec:** `docs/REQUIREMENTS-grilled.md` · **Original requirements:** `REQUIREMENTS.md`
**Last updated:** 2026-12-17
**Owners:** Product: repository owner · Engineering: repository owner (implementer works under the R8 change-approval process, spec §10) · Ops/Support: repository owner *(assumed: one person holds all three roles)*

## 1. Summary

Gear Tracker is a private, mobile-friendly web app for two people (the owner and their brother) to track outdoor gear they are hunting for and gear they already own. Users sort candidate products into free-text categories, record rich comparison details (price, weight, packed size, specs, pros and cons), compare candidates side by side, and move the winner into their owned gear in one step. Owned gear can be imported from a PackWizard CSV export. The app runs entirely on Cloudflare's free tier, behind Google sign-in through Cloudflare Access, with code in the owner's own repository. The first production outcome it must deliver is a decision on a packable rain shell: Montbell Versalite or Arc'teryx Alpha SL.

## 2. Problem and opportunity

Today, gear research lives in browser tabs, notes and memory. Comparing two jackets means re-finding weights and prices, and nothing connects "what I'm researching" with "what I already own", which sits separately in PackWizard. A document or spreadsheet was explicitly rejected (R6): it doesn't work well on a phone and doesn't keep owned gear and wishlist together.

The owner is shopping for a rain shell now, so the opportunity is immediate. Once this ships, each user has one place, on any device, where every category shows both the candidates and what they already own, with a comparison view that makes the trade-offs plain, at zero running cost.

## 3. Users and personas

| Persona | Who they are | Primary jobs to be done | Access level |
|---------|--------------|-------------------------|--------------|
| Owner | Owns the code and the Cloudflare account; active outdoor-gear buyer; PackWizard user | Research and compare candidates for a purchase; decide; record the purchase; keep an owned-gear inventory in sync with PackWizard; operate and back up the app | Allowlisted Google account; sees only own data; admin of Cloudflare, Access policy and repo |
| Brother | Second allowlisted user | Same research, compare and inventory jobs for his own gear | Allowlisted Google account; sees only own data (FR-1, AD-3) |

No other users exist. There is no public sign-up, sharing or read-only link (spec §2 non-goals).

## 4. Goals, success metrics and non-goals

### Goals
- Give each user one place to collect, compare and decide between gear candidates, by category (FR-2, FR-3, FR-4).
- Keep owned gear beside the wishlist, filled by hand or from PackWizard (FR-5, FR-6, FR-7).
- Work equally well on a phone and a desktop (FR-8).
- Run at $0/month with code and data fully owned and portable (R7, spec §5, F-9).

### Success metrics
| Metric | Baseline | Target | How measured | Timeframe |
|--------|----------|--------|--------------|-----------|
| Rain-shell decision made in the app | No decision; research scattered | Both Versalite and Alpha SL entered in a "Rain shell" category, compared in the comparison view, and the chosen one marked as bought (appears under Owned with source `bought`) | Owner checks the production data (or the F-9 export) | Within 30 days of GA *(timeframe assumed)* |

Running cost of $0 is a hard constraint rather than a success metric; it is a release criterion in §8.5 and monitored in §8.3.

### Non-goals
Carried over from spec §2:
- Automatic product suggestions (R3, AD-5). Deferred; see F-10 and OQ-3.
- Price tracking, price-drop alerts, retailer scraping.
- Sharing lists between users or public links.
- Public sign-up or more than the two allowlisted accounts.
- Pre-seeded product data (users enter the Versalite and Alpha SL themselves).
- Pack and trip planning, base-weight per trip (PackWizard covers it).
- Native mobile apps and offline mode.

Added by this PRD:
- A formal availability SLO, paging or alerting. Operation is best effort on Cloudflare's platform (see §8.1).

## 5. Key user journeys

### J-1: First sign-in (FR-1)
1. User opens the app URL; Cloudflare Access redirects to Google sign-in.
2. User signs in with an allowlisted account; the app verifies the Access JWT, creates the user record on first request, and shows the (empty) category list at `/`.

**Unhappy paths:** a non-allowlisted Google account sees Cloudflare Access's denial page and the app never runs. A request that reaches the app with a missing or invalid JWT gets `401` and no data is touched.

### J-2: Research and compare a rain shell (FR-2, FR-3, FR-4)
1. On `/`, the user types "Rain shell" and confirms; a section appears.
2. In `/c/[categoryId]`, they add "Versalite Jacket" (Montbell) and "Alpha SL Jacket" (Arc'teryx) with price, weight, packed size, specs, pros/cons and notes; rows persist after reload.
3. They set one to `top_pick`, sort by weight or price, and open `/c/[categoryId]/compare` to see both side by side, specs merged by key.

**Unhappy paths:** typing "rain shell" again reuses the existing category (no duplicate). An invalid value (negative price, rating 7, malformed URL) shows an inline error and nothing is saved (`422`). A network failure keeps the user's input and offers retry. A stale link to a deleted item shows a `404` page with a link home.

### J-3: Mark the winner as bought (FR-7)
1. On the chosen row the user picks "Mark as bought", confirms price paid (pre-filled from listed price) and purchase date (default today).
2. An owned item is created in the same category with source `bought`; the wishlist row becomes `bought` and links to it; the category section shows it under owned gear.

**Unhappy paths:** if the user sets the status back, the app asks whether to delete the linked owned item too. The write is atomic: either both changes happen or neither does.

### J-4: Import owned gear from PackWizard (FR-6)
1. On `/owned/import` the user uploads a PackWizard CSV (≤1 MB).
2. A preview lists each row as Add, Update or Skip, plus rows that failed to parse (by line number); missing categories will be created.
3. The user confirms; adds and updates are written in one transaction. Nothing existing is deleted.

**Unhappy paths:** a non-PackWizard file or one missing required columns is rejected with a message naming the missing columns; nothing is written. Malformed rows are listed and the user can confirm only the valid ones. Re-importing the same file produces only Skips. Unknown weight units become blank weights rather than guesses.

### J-5: Manage owned gear (FR-5)
1. On `/owned`, the user sees owned items grouped by category, with item count and total weight (Σ weight × quantity) per category and overall.
2. They add, edit or delete items by hand.

**Unhappy paths:** deleting an owned item that a wishlist row points to clears that link; deleting a category asks for confirmation and moves its items to "Uncategorised".

### J-6: Download my data (F-9)
1. From the app, the user downloads all their categories, wishlist items and owned items as one file.

**Unhappy paths:** the export contains only the signed-in user's data; an unauthenticated request gets `401`.

## 6. Feature scope

| ID | Feature | Description | Covers | Priority | Release |
|----|---------|-------------|--------|----------|---------|
| F-1 | Sign-in and private data | Cloudflare Access + Google, two-account allowlist, in-app JWT check, every query scoped to the user | FR-1, AD-2, AD-3 | Must | v1 |
| F-2 | Categories | Free-text categories, case/whitespace-insensitive unique per user, rename, delete to "Uncategorised", 1–60 chars; shared by wishlist and owned gear | FR-2, AD-7 | Must | v1 |
| F-3 | Wishlist rows and product details | One product per row (table on desktop, card on mobile), all FR-4 fields, inline validation, status, sort, de-emphasised rejected rows | FR-3, FR-4, AD-6 | Must | v1 |
| F-4 | Comparison view | Side-by-side view of two or more items in a category, every field, specs merged by key | FR-4 (comparison criterion) | Must | v1 |
| F-5 | Owned gear | Owned area grouped by category, manual CRUD, counts and total weights, owned items shown inside each category section | FR-5, AD-7 | Must | v1 |
| F-6 | PackWizard import | Upload, preview (Add/Update/Skip/errors), confirm; upsert on normalised brand + name; never deletes; unit conversion to grams | FR-6, AD-6, AD-8 | Must | v1 (gated on OQ-1) |
| F-7 | Mark as bought | Wishlist item → owned item in one atomic step, linked both ways, undo with prompt | FR-7 | Must | v1 |
| F-8 | Responsive, server-persisted web app | Every flow works at 375 px and on desktop; same data on any device | FR-8, AD-1, AD-4 | Must | v1 |
| F-9 | Download all my data | One-click export of the user's own data | OQ-4 (resolved: in v1), spec §5 ownership, §7 backups | Must | v1 |
| F-10 | Automatic product suggestions | Fill rows from a free, accurate source | R3, AD-5, OQ-3 | Won't (v1) | later |

**F-6 note.** Import is in v1, but its build cannot start until a real PackWizard export is committed to `samples/packwizard-export.csv` (OQ-1; the folder is empty as of 2026-12-17). GA waits for F-6, so this sample is on the launch's critical path. The duplicate-row rule (merge by match key, sum quantities, spec §9) and the optional PackWizard ID match key (OQ-2) are confirmed against that sample.

**F-9 note.** The grilled spec lists this as an open question (OQ-4) but already relies on it for backups (§7) and calls it FR-9. This PRD promotes it to a v1 feature. Format: a single JSON file containing the user's categories, wishlist items and owned items, all fields, in canonical units *(format assumed; see OQ-6)*. This is a new requirement relative to the spec's FR list and is covered by the R8 process as an addition, not a departure.

**F-10 note.** Deliberately out of v1 because no free, key-less option gave accurate specs (AD-5). This is the one original ask (R3, second half) that v1 does not meet.

## 7. Product experience requirements

- **Platforms:** current versions of Chrome, Safari (iOS and macOS), Firefox and Edge *(assumed; spec names only "phone and desktop browser")*. Layout works from 375 px wide upward (FR-8).
- **Layout:** wishlist rows are table rows on desktop and cards on mobile (FR-3). The comparison view scrolls horizontally on narrow screens *(assumed)*.
- **Accessibility:** WCAG 2.2 AA for forms and contrast: all controls keyboard-operable with visible focus, all inputs labelled, text contrast ≥ 4.5:1 (spec §5, which states "WCAG AA"; the 2.2 version is *assumed*).
- **Units and currency:** weight shown in grams ("190 g"), money in USD; stored as integer grams and cents (AD-6). USD only (A4).
- **States:**
  - Empty: `/` with no categories prompts to create the first one; an empty category prompts to add a row; empty Owned prompts to add or import.
  - Loading: saves show a pending state; inputs are not cleared until the server confirms.
  - Error: field-level inline errors for validation (`422`); a retry affordance on network failure with input preserved (spec §9); a `404` page with a link home for missing or foreign items.
  - Destructive actions (delete row, delete non-empty category, undo bought with linked owned item) always confirm.
- **Localisation:** English only *(assumed)*.

## 8. Production readiness: definition of done

The app is production ready (GA) when every item below is met.

### 8.1 Reliability and performance
- [ ] **Availability:** best effort, no SLO. The app relies on Cloudflare Workers/Pages, D1 and Access platform availability; no uptime monitor or paging is added (spec §10; decided for this PRD).
- [ ] **Page performance:** `/` and `/c/[categoryId]` are interactive in < 2 s on a mid-range phone over 4G, verified with Lighthouse mobile emulation (Moto G-class, Slow 4G) against production (spec §5; tool *assumed*).
- [ ] **API latency:** p95 < 300 ms for server routes, verified from Cloudflare Workers logs/analytics over at least 100 production requests (spec §5; method *assumed*).
- [ ] **Load:** handles 2 users with up to 500 items each (wishlist + owned) without hitting D1 free limits (5 GB, 5M rows read/day, 100k rows written/day); verified by seeding a local D1 to that size and running the E2E suite (spec §5; 500-item figure *assumed* from "a few hundred").
- [ ] **Atomicity:** mark-as-bought and import commit are single D1 batches; an integration test forces a failure mid-write and confirms no partial data (FR-6, FR-7, spec §9).
- [ ] **Backups and restore:** D1 Time Travel restore rehearsed once on a non-production database before GA; F-9 export file re-imported into a scratch database to confirm it contains all data. RPO: minutes within the 7-day Time Travel window, otherwise the date of the user's last F-9 export. RTO: < 1 day *(RPO/RTO assumed)* (spec §7, §10).

### 8.2 Security and privacy
- [ ] Cloudflare Access application covers the whole production hostname (and any preview hostnames) with Google as IdP and a policy allowing exactly the two Gmail addresses (FR-1, AD-2).
- [ ] The app verifies the `Cf-Access-Jwt-Assertion` signature, audience and expiry on every request and returns `401` otherwise; integration test covers missing, malformed, wrong-audience and expired tokens (FR-1, spec §11).
- [ ] The dev-only identity header is ignored in production; a test confirms a production build rejects it (AD-2).
- [ ] Every query filters on `user_id`; integration tests prove user A cannot read, update, delete, compare, export or import against user B's rows, and foreign IDs return `404`, indistinguishable from missing (AD-3, spec §8).
- [ ] All SQL is parameterised (code review + grep check for string-built SQL) (spec §5).
- [ ] CSV uploads are capped at 1 MB (larger → rejected, test) and parsed server-side as plain text; no formula or HTML from a CSV is rendered unescaped (spec §5).
- [ ] Product URLs open in a new tab with `rel="noopener noreferrer"` and only `http`/`https` schemes are accepted (FR-4; scheme rule *assumed*).
- [ ] No secrets in the repository; the only stored personal data is each user's email (spec §5 privacy). Data is kept until the user deletes it (spec §7 retention).
- [ ] Dependency vulnerability alerts enabled on the GitHub repo (Dependabot alerts, free) and `npm audit` shows no high/critical issues at release *(assumed; free, no R8 cost trigger)*.

### 8.3 Observability
- [ ] Cloudflare Workers logs and analytics enabled for the production project; server errors are logged with route and status but without request bodies or item content *(log-content rule assumed)* (spec §10).
- [ ] Owner reviews the Cloudflare dashboard (errors, D1 usage vs free limits, billing at $0) monthly for the first 3 months *(cadence assumed)*. No automated alerts (decided for this PRD).

### 8.4 Quality
- [ ] Every acceptance criterion of FR-1 to FR-8 passes, plus F-9's criteria (§5 J-6).
- [ ] Unit tests (Vitest): validation rules, unit conversion (oz/lb/kg → g, dollars → cents), match-key normalisation, CSV parse and diff against `samples/packwizard-export.csv` (spec §11).
- [ ] Integration tests (Miniflare + local D1): per-user isolation, import idempotency (second import = all Skips), import never deletes, mark-as-bought transaction and undo (spec §11).
- [ ] End-to-end (Playwright) at desktop and 375 px: create "Rain shell", add Versalite and Alpha SL, compare, mark one as bought, see it under Owned (spec §11).
- [ ] Edge cases from spec §9 each have a test: case/whitespace duplicate categories; malformed CSV rows reported by line; mixed/blank weight units; duplicate rows in one import file; network failure keeps input; stale links → `404`.
- [ ] Accessibility check: axe (via Playwright) reports no serious/critical violations on all five UI routes, and every flow is completed once by keyboard only *(tool assumed)*.

### 8.5 Deployment and operations
- [ ] Environments: local (`wrangler dev`, local D1, dev identity header) and one production Cloudflare project; any preview deployments are behind Access (spec §10).
- [ ] Push to `main` deploys through the Cloudflare Git integration; tests run before merge to `main` (locally or in a free GitHub Actions workflow) *(CI gate assumed)*.
- [ ] Schema is created only by versioned SQL files in `migrations/`, applied with `wrangler d1 migrations apply` before deploys that change it; any data-dropping or rewriting migration has owner sign-off (spec §7, §10, R8).
- [ ] Rollback rehearsed once: roll back to the previous deployment in the Cloudflare dashboard (spec §10).
- [ ] Cost: production uses only Workers/Pages, D1 and Zero Trust Access on the free plan; no payment method is required for any of them, and no paid service, API key or dependency was added (spec §5, R7).
- [ ] Runbook (`docs/RUNBOOK.md`) covers: adding/removing an allowlisted user in Access; applying migrations; rolling back a deployment; restoring D1 with Time Travel; restoring from an F-9 export; checking free-tier usage *(document location assumed)*.
- [ ] Support: the owner is the sole support contact for both users.

### 8.6 Compliance and documentation
- [ ] `README.md` covers local setup, the dev identity header, running tests, and deploying.
- [ ] Short in-app or README help for the PackWizard import: how to export from PackWizard and what Add/Update/Skip mean.
- [ ] The grilled spec and this PRD are updated for any R8-approved departures before GA.

## 9. Dependencies

| Dependency | Used for | Risk if late or unavailable |
|------------|----------|-----------------------------|
| Real PackWizard CSV export in `samples/` (owner) | Building and testing F-6 (OQ-1) | **Blocks F-6 and therefore GA** |
| Cloudflare account with Workers/Pages, D1, Zero Trust (free) | Hosting, database, auth (AD-1, AD-2) | Nothing can deploy; free-tier terms changing would break the $0 constraint |
| Google accounts for both users (A2) | Sign-in through Access | A user cannot sign in |
| Hostname: custom domain or `*.pages.dev` / `*.workers.dev` (A3, OQ-5) | Access application and production URL | Delays deploy only; default subdomain is a fallback |
| GitHub repository (owner's) | Code ownership, Git-integration deploys | Deploy pipeline unavailable |
| SvelteKit + `@sveltejs/adapter-cloudflare`, Wrangler, Vitest, Playwright, Miniflare | Build and tests (AD-4, spec §11) | Low; mature open-source tools |
| PackWizard export format stability | Ongoing imports | A format change breaks import until the mapping is updated |

## 10. Release plan

| Milestone | Audience | Contents | Entry criteria | Exit criteria |
|-----------|----------|----------|----------------|---------------|
| M0: Foundation | Owner | Cloudflare project, D1, Access app with both emails, SvelteKit skeleton, migrations, F-1 | Cloudflare account ready (A2) | Signed-in owner sees an empty home page in production; unauthenticated request gets `401` |
| M1: Alpha | Owner only (in production) | F-2, F-3, F-4, F-5, F-7, F-8, F-9 | M0 done | Owner completes J-2 and J-3 on phone and desktop; §8.4 tests for these features pass |
| M2: Import | Owner | F-6 | `samples/packwizard-export.csv` committed (OQ-1), OQ-2 settled | Owner imports their real PackWizard closet; second import is all Skips |
| GA | Owner and brother | All v1 features | M1 and M2 done | Every §8 item ticked (go/no-go checklist); brother informed of the URL and signs in successfully |
| Post-v1 | — | F-10 investigation (OQ-3) | GA plus success metric met | Owner decision under R8 |

Rollout method: there is a single production environment and both users are already on the Access allowlist, so the "audience" of each milestone is controlled by when the owner tells the brother about the app. Rollback is via the Cloudflare dashboard (code) and D1 Time Travel (data).

## 11. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation | Related |
|------|------------|--------|------------|---------|
| PackWizard sample never arrives, delaying GA | Medium | High | M1 ships everything else to the owner first; sample request tracked as the first action; GA date set only once it lands | OQ-1, F-6 |
| PackWizard export lacks brand or category columns, weakening the brand + name match key | Medium | Medium | Settle OQ-2 against the sample; fall back to name-only key or PackWizard ID; preview step means no silent duplicates | A1, OQ-2, AD-8 |
| Access JWT verification misconfigured (wrong audience/team), allowing a gate bypass or locking users out | Low | High | §8.2 tests for each token failure case; verify against production once in M0 | FR-1, AD-2 |
| Data loss beyond the 7-day Time Travel window (bad edit, bad migration) | Low | High | F-9 export in v1; R8 sign-off for destructive migrations; restore rehearsal (§8.1) | spec §7, OQ-4 |
| Cloudflare free-tier terms change or a limit is hit | Low | Medium | Usage far below limits (spec §5); monthly dashboard check; plain SQL migrations keep the data portable | AD-1, R7 |
| Last-write-wins overwrites an edit made on another device | Low | Low | Accepted for 2 users editing their own data | A6 |
| Users expect suggestions (R3) and find manual entry tedious | Medium | Low | Stated non-goal; rich manual form; revisit in OQ-3 | AD-5, F-10 |
| Lock-in to D1 / Workers APIs | Low | Low | Plain SQL migrations, JSON export | AD-1 |

## 12. Assumptions

Carried over from the spec:
- A1. PackWizard can export owned gear as CSV with at least name, category and weight columns, possibly LighterPack-style. *Check against the sample (OQ-1).*
- A2. Both users have Google accounts; the owner can set up a free Cloudflare account with Zero Trust.
- A3. The owner uses a custom domain or a `*.pages.dev` / `*.workers.dev` hostname; Access works with either.
- A4. USD is the only currency.
- A5. Quantity, purchase date and price paid are enough for owned gear in v1.
- A6. Last-write-wins is acceptable for concurrent edits.

New in this PRD:
- A7 *(new)*. One person (the owner) is product, engineering and ops/support owner.
- A8 *(new)*. The success metric is checked within 30 days of GA.
- A9 *(new)*. Supported browsers are current Chrome, Safari, Firefox and Edge; English only.
- A10 *(new)*. "WCAG AA" in the spec means WCAG 2.2 AA, checked with axe plus a keyboard-only pass.
- A11 *(new)*. Lighthouse mobile emulation and Workers analytics are adequate ways to verify the performance NFRs.
- A12 *(new)*. "A few hundred items" is tested at 500 items per user.
- A13 *(new)*. RPO is minutes within 7 days (Time Travel) or the last export beyond that; RTO < 1 day.
- A14 *(new)*. Dependabot alerts, `npm audit`, axe and an optional GitHub Actions test workflow are free and need no R8 sign-off as cost items.
- A15 *(new)*. The F-9 export is a single JSON file of the user's own data in canonical units.
- A16 *(new)*. Product URLs accept only `http`/`https`; server logs exclude request bodies.
- A17 *(new)*. Ops review is a monthly dashboard check for the first 3 months.

## 13. Open questions

| # | Question | Blocks | Owner / how to resolve |
|---|----------|--------|------------------------|
| OQ-1 | PackWizard's exact CSV columns, weight units and category representation; full closet or per-pack export? | **F-6 build and GA** | Owner commits a real export to `samples/packwizard-export.csv` |
| OQ-2 | Use PackWizard's own ID (if present) as a stronger match key than brand + name? | F-6 | Settle once OQ-1 is answered |
| OQ-3 | Revisit automatic suggestions with a free, accurate source | F-10 (post-v1) | Owner, after v1 |
| OQ-4 | ~~Add a data export?~~ **Resolved:** yes, in v1 as F-9 | — | — |
| OQ-5 | Custom domain or default Cloudflare subdomain? | M0 deploy (not a blocker; default works) | Owner, at deploy time |
| OQ-6 *(new)* | Is a JSON export enough, or is a CSV owned-gear export (e.g. for re-import to PackWizard) also wanted? | F-9 detail | Owner, before M1 |

## Appendix A: Traceability

| Spec item | Where it lands in this PRD |
|-----------|----------------------------|
| FR-1 Sign-in and per-user data | F-1 (v1), J-1, 8.2 |
| FR-2 Categories | F-2 (v1), J-2, 8.4 |
| FR-3 Wishlist rows | F-3 (v1), J-2, 7 |
| FR-4 Product details | F-3 (fields), F-4 (comparison) (v1), J-2, 8.2 (URL rule) |
| FR-5 Owned gear | F-5 (v1), J-5 |
| FR-6 PackWizard import | F-6 (v1, gated on OQ-1), J-4, 8.1 atomicity, 8.2 upload cap, 8.4 |
| FR-7 Mark as bought | F-7 (v1), J-3, 8.1 atomicity, 4 success metric |
| FR-8 Web app format | F-8 (v1), 7 |
| "FR-9" data export (spec §5, §7, OQ-4) | F-9 (v1), J-6, 8.1 backups |
| AD-1 Cloudflare hosting | F-8, 8.5, 9, 11 |
| AD-2 Cloudflare Access + Google | F-1, 8.2, 11 |
| AD-3 Per-user data | F-1, 8.2 |
| AD-4 SvelteKit | F-8, 9 |
| AD-5 No suggestions in v1 | F-10 (Won't v1), 4 non-goals, 11 |
| AD-6 Grams and cents | F-3, F-6, 7 |
| AD-7 Shared category list | F-2, F-5 |
| AD-8 Preview-then-upsert import | F-6, 11 |
| NFR cost ($0) | 8.5, 8.3, 4 goals |
| NFR scale | 8.1 load |
| NFR performance | 8.1 page performance, API latency |
| NFR security | 8.2 |
| NFR privacy | 8.2 |
| NFR accessibility | 7, 8.4 |
| NFR ownership and portability | F-9, 8.5 migrations, 4 goals |
| Spec §7 data model, deletion, retention, migrations, backups | 8.1 backups, 8.2 retention, 8.5 migrations; full model stays in spec §7 |
| Spec §8 interfaces and error codes | 5 journeys, 7 states, 8.2; full detail stays in spec §8 |
| Spec §9 edge cases | 5 unhappy paths, 8.4 |
| Spec §10 rollout and operations, R8 process | 8.3, 8.5, 10 |
| Spec §11 testing strategy | 8.4 |
| A1–A6 | 12 (carried over); A1 also 11 |
| OQ-1 | 13, F-6, 9, 11 (launch-blocking) |
| OQ-2 | 13, F-6, 11 |
| OQ-3 | 13, F-10 (later) |
| OQ-4 | Resolved → F-9 (v1) |
| OQ-5 | 13, 9 |
| R1–R8 (original) | Via the spec's own traceability table; R3 suggestions deferred (F-10), R7 → 8.5, R8 → 8.5 and 10 |

## Appendix B: Glossary

Spec glossary terms (User, Category, Wishlist item, Owned item, Status, Import, Match key) apply unchanged; see `docs/REQUIREMENTS-grilled.md` §3. Added here:

| Term | Meaning |
|------|---------|
| F-# | Stable feature ID in this PRD; never renumbered once shared. |
| J-# | Key user journey in §5. |
| GA | General availability: both users using the app in production with every §8 item met. |
| Export | The F-9 download of all of a user's own data. |
| R8 process | The owner sign-off required before adding cost, departing from the spec, or running destructive migrations (spec §10). |
