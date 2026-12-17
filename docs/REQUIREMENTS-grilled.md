# Gear Tracker: Requirements

**Status:** Draft (produced by grill-with-docs from `REQUIREMENTS.md`)
**Last updated:** 2026-12-17

## 1. Overview

Gear Tracker is a small web app for tracking outdoor gear: the gear its users are **hunting for** (a wishlist organised by category) and the gear they **already own**. Its first real use is choosing a packable rain shell, with the Montbell Versalite and the Arc'teryx Alpha SL as the current top picks.

The app has two users, the owner and their brother. Each signs in with a Google account and sees only their own data. Users create categories (for example "rain shell") and add one product per row, with brand, price, weight, packed size, specs, rating, pros and cons, and notes, so candidates can be compared side by side. Owned gear sits in a separate section, which can be filled by importing a PackWizard CSV export. A wishlist item that is bought moves into owned gear in one step.

The owner owns the code, kept in their own Git repository, and hosting costs nothing: the app runs entirely on Cloudflare's free tier.

## 2. Goals and non-goals

### Goals
- A responsive web app that works equally well on a phone and on a desktop.
- Free-text categories that group wishlist products and owned gear in one shared list per user.
- Manual entry of products, with rich comparison fields.
- Owned-gear tracking, including a repeatable import of PackWizard CSV exports.
- A "mark as bought" flow from the wishlist into owned gear.
- Hosting and operation at zero cost, with code fully owned by the owner.

### Non-goals (v1)
- **Automatic product suggestions** (R3, "have suggestions fill it in"). Every option that costs nothing and needs no API key gave inaccurate specs, so suggestions are out of scope for v1. See OQ-3.
- Price tracking, price-drop alerts or scraping retailer sites.
- Sharing lists between users, or public read-only links.
- Public sign-up or accounts beyond the two allowlisted Google accounts.
- Pre-seeded product data. Users add the Versalite and Alpha SL themselves.
- Pack and trip planning: building trip lists or base-weight totals per trip (PackWizard covers this).
- Native mobile apps or offline mode.

## 3. Glossary

| Term | Meaning in this document |
|------|--------------------------|
| User | One of the two allowlisted Google accounts. Identified by verified email. |
| Category | A free-text, user-defined grouping (for example "Rain shell"). Shared between a user's wishlist and owned gear. Unique per user, case-insensitively. |
| Wishlist item | A product the user is considering buying. One row in a category. |
| Owned item | A piece of gear the user owns. Entered by hand, imported, or created through "mark as bought". |
| Status | The state of a wishlist item: `considering`, `top_pick`, `rejected` or `bought`. |
| Import | Uploading a PackWizard CSV export to create or update owned items. |
| Match key | The value used to recognise an owned item that was imported before: normalised `brand + name`. |

## 4. Functional requirements

### FR-1: Sign-in and per-user data  (from R1, R7)
Access to the app is gated by Cloudflare Access with Google as the identity provider. Only the two allowlisted Gmail addresses can reach the app. The app reads the verified user email from the Access JWT (`Cf-Access-Jwt-Assertion`), checks the JWT, and scopes every read and write to that user.
**Acceptance criteria:**
- Given a visitor who is not signed in, when they open the app URL, then Cloudflare Access sends them to Google sign-in.
- Given a Google account that is not on the allowlist, when it signs in, then access is denied and the app never runs.
- Given user A is signed in, when they view any page or call any API, then they never see or change user B's categories, wishlist items or owned items.
- Given a request reaches the app with a missing or invalid Access JWT, then the app responds `401` and touches no data.

### FR-2: Categories  (from R2)
A user creates a category by typing its name. Each category gets its own section, listing the wishlist items in it and the owned items in it.
**Acceptance criteria:**
- Given the user types "Rain shell" and confirms, then a "Rain shell" section appears.
- Given a category "Rain shell" exists, when the user creates "rain shell", then no duplicate is created and the existing one is used. Uniqueness is per user and ignores case and surrounding whitespace.
- The user can rename a category, and can delete it. Deleting a category that holds items asks for confirmation; its items then become "Uncategorised" and are not deleted.
- Category names are 1–60 characters.

### FR-3: Wishlist rows  (from R3)
Inside a category, each wishlist item is one row: a table row on desktop, a card on mobile. The user adds, edits and deletes rows by hand.
**Acceptance criteria:**
- Given the user is in "Rain shell", when they add "Versalite Jacket" by brand "Montbell", then a new row appears in that category and is still there after a reload.
- The user can change any field in place, or in an edit form, and delete a row after confirming.
- Rows can be sorted by weight, price, rating or status. The default order is status (top picks first), then rating.
- Rows with status `rejected` are visually de-emphasised. Rows with status `bought` link to the owned item they created.

### FR-4: Product details  (from R4)
Each wishlist item has these fields:

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| name | text (≤120) | yes | e.g. "Alpha SL Jacket" |
| brand | text (≤60) | no | |
| price_usd | decimal, ≥0 | no | Stored in cents. Displayed as USD. |
| weight_g | integer, ≥0 | no | Grams |
| packed_size | text (≤60) | no | Free text, e.g. "fits in fist" |
| packed_volume_l | decimal, ≥0 | no | Litres |
| url | URL | no | Product page. Opens in a new tab. |
| status | enum | yes | `considering` (default), `top_pick`, `rejected`, `bought` |
| rating | integer 1–5 | no | The user's own priority or rank |
| pros | list of short text | no | |
| cons | list of short text | no | |
| specs | list of key/value pairs | no | e.g. `Membrane: Gore-Tex`, `Pit zips: no` |
| notes | text (≤5,000) | no | |

**Acceptance criteria:**
- Given the user enters weight "190", then it is stored as 190 g and shown as "190 g".
- Given the user enters an invalid value (negative price, rating 7, malformed URL), then the field shows an inline error and nothing is saved.
- Given two or more items in one category, the user can view them side by side in a comparison view showing every field, specs merged by key.

### FR-5: Owned gear  (from R5)
A separate "Owned" area lists owned items, grouped by the same categories. Owned item fields: name, brand, category, weight_g, quantity (default 1), price_paid_usd, purchase_date, url, notes, source (`manual`, `import` or `bought`).
**Acceptance criteria:**
- The user can add, edit and delete owned items by hand.
- Each category section shows owned items next to wishlist items, so the user can see what they already have in "Rain shell".
- The Owned area shows the item count and the total weight (Σ weight × quantity) per category and overall.

### FR-6: PackWizard import  (from R5)
The user uploads a PackWizard CSV export. The app parses it, maps PackWizard categories to the user's categories (creating any that are missing), and shows a preview before anything is written.
**Acceptance criteria:**
- Given a valid export, when it is uploaded, then a preview lists each row as **Add** (no match), **Update** (match on normalised brand + name) or **Skip** (identical), along with any rows that could not be parsed.
- Given the user confirms, then adds and updates are written in one transaction, and existing owned items missing from the file are **never deleted**.
- Given the same file is imported twice, then the second import produces only Skips.
- Weights in the file that are in oz, lb or kg are converted to grams.
- Given a file that is not a PackWizard CSV, or is missing required columns, then the import is rejected with a message naming the missing columns, and nothing is written.
- The column mapping is built and tested against a real export committed to `samples/` (see OQ-1).

### FR-7: Mark as bought  (from R4, R5)
**Acceptance criteria:**
- Given a wishlist item, when the user picks "Mark as bought" and enters price paid (pre-filled with the listed price) and a purchase date (default today), then an owned item is created in the same category with source `bought`, the wishlist item's status becomes `bought`, and the two are linked.
- Given the user undoes it (sets the status back), the app asks whether to delete the linked owned item as well.

### FR-8: Web app format  (from R6)
The product is a deployed web application, not a document or spreadsheet.
**Acceptance criteria:**
- Every flow (FR-2 to FR-7) can be completed on a 375 px-wide phone screen and on a desktop browser.
- Data persists on the server. Signing in on another device shows the same data.

## 5. Non-functional requirements

- **Cost:** $0 per month. The app runs only on Cloudflare free-tier products: Workers/Pages, D1 and Zero Trust Access (free for up to 50 users). It adds no paid API, key or service (see R8 process, §10).
- **Scale:** 2 users and a few hundred items each, far below the D1 free limits (5 GB storage, 5M rows read and 100k rows written per day).
- **Performance:** pages are interactive in under 2 s on a mid-range phone over 4G. API responses take under 300 ms at the 95th percentile.
- **Security:** authentication is handled by Cloudflare Access. The app also checks the Access JWT, so a bypass of the gate fails safe. All SQL is parameterised. CSV uploads are capped at 1 MB and parsed server-side as plain text.
- **Privacy:** the only personal data stored is each user's email address.
- **Accessibility:** forms are keyboard-operable and labelled, and contrast meets WCAG AA.
- **Ownership and portability:** all code lives in the owner's GitHub repository. The schema lives in versioned SQL migrations, and data can be exported (see FR-9 in OQ-4).

## 6. Architecture and key decisions

A single SvelteKit app, deployed to Cloudflare (adapter-cloudflare), serves both the UI and the server routes. Server routes read and write a Cloudflare D1 (SQLite) database. Cloudflare Access sits in front of the whole hostname and handles Google sign-in.

```
Browser ──> Cloudflare Access (Google SSO, 2-email allowlist)
              └─> SvelteKit on Cloudflare (UI + server routes, JWT verify)
                    └─> D1 (SQLite)
```

### AD-1: Host on Cloudflare (Pages/Workers + D1)
- **Decision:** Cloudflare for compute, static assets and database.
- **Alternatives considered:** Vercel + Supabase (free Supabase projects pause when idle); GitHub Pages with browser storage (no data shared across devices).
- **Rationale / trade-offs:** one provider, a generous free tier that doesn't pause, and SQLite fits the data size. The cost is lock-in to D1 and Workers runtime APIs, kept low by plain SQL migrations.
- **Driven by:** R7, FR-8

### AD-2: Authentication through Cloudflare Access with Google
- **Decision:** gate the app with Cloudflare Access (Zero Trust free plan), Google as the identity provider, and an allowlist of two Gmail addresses. The app trusts the identity only after verifying the Access JWT.
- **Alternatives considered:** in-app Google OAuth (Auth.js or similar).
- **Rationale / trade-offs:** no auth code, sessions or secrets in the app. Adding a user means editing the Access policy. The cost is that auth depends on Cloudflare and local development needs a mocked identity (a dev-only header).
- **Driven by:** R1, R7, FR-1

### AD-3: Separate data per user
- **Decision:** every row carries `user_id`, and every query filters on it.
- **Alternatives considered:** a fully shared workspace; separate data with cross-viewing.
- **Driven by:** FR-1

### AD-4: SvelteKit frontend
- **Decision:** SvelteKit with `@sveltejs/adapter-cloudflare`. Server `load` functions and form actions access D1 directly.
- **Alternatives considered:** React (Vite) with Pages Functions; Next.js through OpenNext.
- **Rationale / trade-offs:** small bundle, simple full-stack model, first-class Cloudflare support.
- **Driven by:** R6, FR-8

### AD-5: No automatic suggestions in v1
- **Decision:** leave out R3's "have suggestions fill it in".
- **Alternatives considered:** an AI model with the owner's API key (costs money, rejected); Cloudflare Workers AI on the free quota (free, but small models invent prices and weights); a built-in starter list (goes stale).
- **Rationale / trade-offs:** the owner set the condition "completely free, no API key, or skip it", and storing made-up specs would undermine the comparison. Revisit in OQ-3.
- **Driven by:** R3, R7

### AD-6: Canonical units are grams and USD cents
- **Decision:** store weight as integer grams and money as integer US cents. Imports convert to these units.
- **Driven by:** R4, FR-4, FR-6

### AD-7: One shared category list for wishlist and owned gear
- **Decision:** a single `categories` table per user, referenced by both wishlist and owned items.
- **Alternatives considered:** separate category lists for each.
- **Rationale / trade-offs:** lets "what I own vs what I'm hunting" show together in one category section. Import maps PackWizard categories into it.
- **Driven by:** R2, R5, FR-5

### AD-8: Import is a preview-then-upsert, never a delete
- **Decision:** two steps (parse and preview, then confirm). Matching is on normalised brand + name, and existing items are never deleted.
- **Alternatives considered:** append always (creates duplicates); replace all (loses edits made in the app).
- **Driven by:** R5, FR-6

## 7. Data model

D1 (SQLite). Every table has `created_at` and `updated_at` (ISO-8601 UTC). IDs are text UUIDs.

- **users**: `id`, `email` (unique, from the Access JWT). Created on first request.
- **categories**: `id`, `user_id` → users, `name`, `name_key` (lower-cased, trimmed), `sort_order`. Unique (`user_id`, `name_key`).
- **wishlist_items**: `id`, `user_id`, `category_id` → categories (nullable = Uncategorised), `name`, `brand`, `price_cents`, `weight_g`, `packed_size`, `packed_volume_l`, `url`, `status` (CHECK in the enum), `rating` (CHECK 1–5), `pros` (JSON array), `cons` (JSON array), `specs` (JSON array of `{key, value}`), `notes`, `owned_item_id` → owned_items (nullable, set when bought).
- **owned_items**: `id`, `user_id`, `category_id` (nullable), `name`, `brand`, `weight_g`, `quantity` (default 1), `price_paid_cents`, `purchase_date`, `url`, `notes`, `source` (`manual`, `import`, `bought`), `match_key` (normalised brand + name, indexed per user).

**Deletion:** deleting a category sets `category_id` to NULL on its items. Deleting an owned item clears any `wishlist_items.owned_item_id` that points to it.
**Retention:** data is kept until the user deletes it. There is no automatic expiry.
**Migrations:** versioned SQL files in `migrations/`, applied with `wrangler d1 migrations apply`. Any migration that drops or rewrites data needs owner sign-off (R8).
**Backups:** D1 Time Travel (point-in-time restore, 7 days on the free plan) plus the JSON export (OQ-4).

## 8. Interfaces

**UI routes:**
- `/`: list of categories, each with a summary (wishlist count, owned count, top pick).
- `/c/[categoryId]`: the category section, with wishlist rows (table or cards), owned items in this category, add-row, sort and compare.
- `/c/[categoryId]/compare`: side-by-side comparison of selected wishlist items.
- `/owned`: owned gear grouped by category, with totals.
- `/owned/import`: upload, then preview, then confirm.

**Server actions and endpoints** (SvelteKit form actions or `+server.ts`, all scoped to the user):
- Create, read, update and delete for categories, wishlist items and owned items.
- `POST /owned/import/preview` (multipart CSV, ≤1 MB) returns `{adds[], updates[], skips[], errors[{line, message}]}`.
- `POST /owned/import/commit` (the preview token or payload) writes in one D1 batch.
- `POST /wishlist/[id]/bought` with `{price_paid_cents, purchase_date}`.

**Error responses:** `401` for a missing or invalid Access JWT; `404` for an item that doesn't exist or belongs to another user (no distinction, so other users' IDs aren't revealed); `422` with field-level messages for failed validation.

**External integrations:** Cloudflare Access (identity) and PackWizard (file import only, no API).

## 9. Error handling and edge cases

- Duplicate category names that differ only in case or whitespace resolve to the existing category.
- Malformed CSV rows are reported by line number in the preview. The user can confirm the valid rows only.
- A CSV with weights in mixed units, or with blank weights: values are converted where a unit is known, and left as null otherwise.
- The same item appears twice in one import file: the two are merged by match key, quantities summed (to confirm against the sample, OQ-1).
- Concurrent edits from two devices: last write wins. This is acceptable for 2 users editing their own data.
- Network failure during a save: the UI keeps the user's input and shows a retry. Server writes for a single action are atomic.
- A deleted category or item reached through a stale link: `404` page with a link back home.

## 10. Rollout and operations

- **Environments:** local (`wrangler dev` with a local D1 and a dev-only identity header), production (one Cloudflare project). Preview deployments per branch are optional, and are also behind Access.
- **Deploy:** pushing to `main` triggers the Cloudflare Git integration build. Migrations are applied by hand before deploys that change the schema.
- **Rollback:** roll back to the previous deployment in the Cloudflare dashboard. For data, use D1 Time Travel.
- **Monitoring:** Cloudflare Workers analytics and logs (free). No paging or alerts at this scale.
- **Change-approval process (R8).** The implementer must get the owner's sign-off before:
  1. adding any new third-party service, paid tier or dependency that could cost money;
  2. departing from any FR or AD in this document;
  3. any schema migration that could drop or rewrite data.

  UI and UX details not covered by this spec are the implementer's call.

## 11. Testing strategy

- **Unit (Vitest):** validation, unit conversion (oz, lb, kg to g; dollars to cents), match-key normalisation, CSV parsing and diffing against `samples/packwizard-export.csv`.
- **Integration:** server routes against a local D1 (Miniflare). Cover per-user isolation, so user A cannot read or modify user B's rows; import idempotency; and the mark-as-bought transaction.
- **End-to-end (Playwright):** at desktop and 375 px widths: create "Rain shell", add the Montbell Versalite and Arc'teryx Alpha SL, compare them, mark one as bought, and see it under Owned.
- **Auth:** a request without a valid Access JWT gets `401`.

## 12. Assumptions

- A1. PackWizard can export owned gear as CSV, with at least name, category and weight columns. It may follow the LighterPack-style layout. *Check against the sample (OQ-1).*
- A2. Both users have Gmail or Google accounts, and the owner can set up a free Cloudflare account with Zero Trust.
- A3. The owner holds a domain or uses a `*.pages.dev` / `*.workers.dev` hostname. Access works with either.
- A4. USD is the only currency needed. Non-USD prices are converted by the user before entry.
- A5. Owned-item fields (quantity, purchase date, price paid) are enough for owned gear. Condition, wear and consumable flags are not needed in v1.
- A6. Last-write-wins is acceptable for concurrent edits.

## 13. Open questions

| # | Question | Related | Owner / how to resolve |
|---|----------|---------|------------------------|
| OQ-1 | What are PackWizard's exact CSV columns, weight units and category representation? Does it export per-pack lists or the full gear closet? | FR-6, A1 | Owner exports a real CSV to `samples/packwizard-export.csv` before import work starts |
| OQ-2 | Should owned items imported from PackWizard keep PackWizard's own ID, if the export has one, as a stronger match key than brand + name? | FR-6, AD-8 | Settle once OQ-1 is answered |
| OQ-3 | Revisit automatic suggestions (R3) after v1: a free option that is accurate enough (for example a curated public dataset, or Workers AI used only to draft notes). | R3, AD-5 | Owner, after v1 |
| OQ-4 | Add a "download all my data" JSON or CSV export, so data stays portable for an owner who owns the code? | NFR ownership | Owner; small, recommended for v1 |
| OQ-5 | Custom domain or a default Cloudflare subdomain? | A3, §10 | Owner, at deploy time |

## Appendix: Traceability to original requirements

| Original (R#) | Original text (short) | Covered by |
|---------------|-----------------------|------------|
| R1 | Web app to track gear hunted for and owned; currently a rain shell (Versalite, Alpha SL) | §1, FR-1, FR-3, FR-5, §11 E2E; seed data out of scope (§2) |
| R2 | Type a category, it gets its own section | FR-2, AD-7 |
| R3 | One product per row; add by hand or have suggestions fill it in | FR-3 (manual rows); suggestions **out of scope for v1** (AD-5, OQ-3) |
| R4 | Brand, price, weight, notes, anything else useful | FR-4, FR-7, AD-6 |
| R5 | Separate owned-gear area, ideally imported from PackWizard | FR-5, FR-6, FR-7, AD-8, OQ-1, OQ-2 |
| R6 | Real web app, not a document or spreadsheet | FR-8, AD-4 |
| R7 | Own the code, host it free | AD-1, AD-2, §5 cost, §10 |
| R8 | Check with the owner before building anything uncertain | §10 change-approval process |
