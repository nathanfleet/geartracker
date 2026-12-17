# CQ-01: Sign in and create my first category (walking skeleton)

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | L |
| **Feature** | F-1 Sign-in and private data; F-2 Categories (create only); F-8 Responsive, server-persisted web app (PRD §6) |
| **Depends on** | none |
| **Blocks** | CQ-02, CQ-03, CQ-08 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **to sign in with Google and create a "Rain shell" category that I can open on my phone or desktop**, so that **I know the app is live, private to me and ready to hold my gear research**.

## Context

This is the thinnest end-to-end path through the real architecture (spec §6): Cloudflare Access → SvelteKit on Cloudflare → D1. It carries all setup work: repo scaffolding, D1 and the first migration, the Access application, the Git-integration deploy, the test gate, logging and the README. Once it's done, every later story adds behaviour to a deployed, authenticated app rather than to a local prototype. Release milestone M0 (PRD §10).

## Scope

### In scope
- SvelteKit app with `@sveltejs/adapter-cloudflare`, Wrangler config, local D1 and production D1.
- First migration in `migrations/`: `users` and `categories` tables (spec §7), with `created_at`/`updated_at`, UUID ids, unique (`user_id`, `name_key`).
- Server hook that reads `Cf-Access-Jwt-Assertion`, verifies it against the Access team's public keys, finds or creates the `users` row by email and puts the user on `locals`. Missing JWT → `401`.
- Dev-only identity header for `wrangler dev` (enabled only in local/dev builds).
- `/`: list of the user's categories (names only), with an empty state that prompts creating the first one, and a create form.
- Create a category (1–60 chars after trimming, `name_key` = trimmed lower-case). Duplicate `name_key` returns the existing category instead of failing (simplest form of the FR-2 rule).
- `/c/[categoryId]`: shows the category name and an empty section ("No products yet"). Foreign or unknown id → `404` page with a link home.
- Cloudflare Access application covering the production hostname, Google IdP, policy allowing exactly the two Gmail addresses.
- Deploy on push to `main` via Cloudflare Git integration; tests run before merge (GitHub Actions, free) *(assumed per PRD §8.5)*.
- Workers logs enabled; server errors logged with route and status, no bodies.
- `README.md`: local setup, dev identity header, running tests, deploying, applying migrations.
- A test/lint step that fails if SQL is built by string concatenation or template interpolation *(assumed: grep-based check)*.

### Out of scope
- JWT signature/audience/expiry failure tests and dev-header-in-production test → CQ-02
- Rename, delete, home summary counts → CQ-04
- Wishlist rows → CQ-03; owned gear → CQ-08

## Slice through the stack

| Layer | Change |
|-------|--------|
| UI | `/` list + create form + empty state; `/c/[categoryId]` empty section; `404` page; mobile-first layout working at 375 px |
| API / interface | Form action `?/createCategory` on `/`; `load` for `/` and `/c/[categoryId]` (see spec §8 Interfaces) |
| Logic | `hooks.server.ts` auth (JWT verify via `jose` *(assumed)*), user upsert; category name validation + `name_key` normalisation |
| Data | `migrations/0001_init.sql`: `users`, `categories` (see spec §7 Data model) |
| Infra / config | Cloudflare project, D1 binding, Access app + policy, Git-integration deploy, Workers logs, GitHub Actions test workflow, Dependabot alerts |

## Acceptance criteria

- [ ] **AC-1:** Given a request carrying a valid Access JWT for `owner@gmail.com` and no `users` row yet, when it loads `/`, then a `users` row with that email is created and the page shows the empty state "Create your first category".
- [ ] **AC-2:** Given the signed-in user types "  Rain shell " and submits, then a category named "Rain shell" (trimmed) appears on `/` and is still listed after a reload and on another device signed in as the same user.
- [ ] **AC-3:** Given the user clicks "Rain shell", then `/c/[categoryId]` shows the heading "Rain shell" and "No products yet".
- [ ] **AC-4 (error):** Given the user submits an empty name or a 61-character name, then the form shows an inline error "Name must be 1–60 characters", nothing is saved, and the response status is `422`.
- [ ] **AC-5 (error):** Given a request with no `Cf-Access-Jwt-Assertion` header (and no dev header in a dev build), when it calls `/` or the create action, then the response is `401` and no row is read or written.
- [ ] **AC-6 (error):** Given user B's category id, when user A opens `/c/[thatId]`, then A sees the `404` page with a link home, identical to an id that does not exist.
- [ ] **AC-7:** Given a 375 px-wide viewport, then creating and opening a category works with no horizontal scrolling.

## Production readiness owned by this story

- [ ] Access application covers the whole production hostname with Google IdP and a two-email allowlist (PRD §8.2)
- [ ] No secrets in the repo; only the user's email is stored (PRD §8.2)
- [ ] Dependabot alerts enabled (PRD §8.2)
- [ ] SQL-parameterisation check in the test run (PRD §8.2)
- [ ] Workers logs/analytics on; errors logged with route + status, no bodies (PRD §8.3)
- [ ] Environments: local (`wrangler dev`, local D1, dev header) and one production project (PRD §8.5)
- [ ] Push to `main` deploys; tests run before merge (PRD §8.5)
- [ ] Schema only via `migrations/`, applied with `wrangler d1 migrations apply` (PRD §8.5)
- [ ] Only free Workers/Pages, D1 and Zero Trust used; no payment method required (PRD §8.5)
- [ ] `README.md` covers local setup, dev header, tests, deploy (PRD §8.6)

## Test plan

- **Unit:** category name validation (0, 1, 60, 61 chars; whitespace trimming); `name_key` normalisation (AC-2, AC-4).
- **Integration / API:** Miniflare + local D1: valid JWT creates user (AC-1); create + list (AC-2); missing JWT → `401` with no DB writes (AC-5); cross-user `404` (AC-6).
- **End-to-end:** Playwright at desktop and 375 px with the dev header: create "Rain shell", reload, open it (AC-2, AC-3, AC-7); empty-name error (AC-4).

## Technical notes

- Follows AD-1 (Cloudflare), AD-2 (Access; app trusts identity only after verifying the JWT), AD-3 (every query filters on `user_id`), AD-4 (SvelteKit).
- Access JWT keys come from `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`; team domain and audience (AUD tag) are env vars, not secrets.
- The dev header (e.g. `X-Dev-User-Email` *(assumed name)*) must be compiled out or rejected outside dev; CQ-02 tests that.
- Use `ON DELETE SET NULL` on future `category_id` foreign keys (spec §7 deletion rule).
- Hostname: default `*.pages.dev`/`*.workers.dev` unless the owner picks a custom domain (OQ-5).

## Demo

1. Open the production URL in a private window; Google sign-in appears; sign in as the owner.
2. See "Create your first category"; create "Rain shell"; it appears in the list.
3. Open it; see "No products yet". Reload; still there.
4. `curl -i <prod-url>/` directly to the origin without a JWT → `401` (or Access denial at the edge).

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-1 Sign-in and private data | partial: Access gate, JWT presence check, user record, per-user scoping |
| F-2 Categories | partial: create, 1–60 validation, `/c/[id]` section |
| F-8 Responsive web app | partial: 375 px layout baseline, server persistence |
| FR-1 | partial (AC-1, AC-5, AC-6) |
| FR-2 | partial (AC-2, AC-3, AC-4) |
| FR-8 | partial (AC-2, AC-7) |
| J-1 First sign-in | full |
| PRD §8.2 Access config, no secrets, Dependabot, SQL check | full |
| PRD §8.3 Workers logs | full |
| PRD §8.5 Environments, deploy, migrations, cost | full |
| PRD §8.6 README | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
