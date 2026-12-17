# CQ-01: Sign in and create my first category (walking skeleton)

| Field | Value |
|-------|-------|
| **Status** | In progress |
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

- [x] **AC-1:** Given a request carrying a valid Access JWT for `owner@gmail.com` and no `users` row yet, when it loads `/`, then a `users` row with that email is created and the page shows the empty state "Create your first category".
- [x] **AC-2:** Given the signed-in user types "  Rain shell " and submits, then a category named "Rain shell" (trimmed) appears on `/` and is still listed after a reload and on another device signed in as the same user.
- [x] **AC-3:** Given the user clicks "Rain shell", then `/c/[categoryId]` shows the heading "Rain shell" and "No products yet".
- [x] **AC-4 (error):** Given the user submits an empty name or a 61-character name, then the form shows an inline error "Name must be 1–60 characters", nothing is saved, and the response status is `422`.
- [x] **AC-5 (error):** Given a request with no `Cf-Access-Jwt-Assertion` header (and no dev header in a dev build), when it calls `/` or the create action, then the response is `401` and no row is read or written.
- [x] **AC-6 (error):** Given user B's category id, when user A opens `/c/[thatId]`, then A sees the `404` page with a link home, identical to an id that does not exist.
- [x] **AC-7:** Given a 375 px-wide viewport, then creating and opening a category works with no horizontal scrolling.

## Production readiness owned by this story

- [ ] Access application covers the whole production hostname with Google IdP and a two-email allowlist (PRD §8.2)
- [x] No secrets in the repo; only the user's email is stored (PRD §8.2)
- [ ] Dependabot alerts enabled (PRD §8.2)
- [x] SQL-parameterisation check in the test run (PRD §8.2)
- [ ] Workers logs/analytics on; errors logged with route + status, no bodies (PRD §8.3)
- [ ] Environments: local (`wrangler dev`, local D1, dev header) and one production project (PRD §8.5)
- [ ] Push to `main` deploys; tests run before merge (PRD §8.5)
- [x] Schema only via `migrations/`, applied with `wrangler d1 migrations apply` (PRD §8.5)
- [ ] Only free Workers/Pages, D1 and Zero Trust used; no payment method required (PRD §8.5)
- [x] `README.md` covers local setup, dev header, tests, deploy (PRD §8.6)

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

- [x] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [x] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`

## Implementation (TDD)

**Implemented:** 2026-12-17 · **Test command:** `npm run test:ci` (SQL check + `vitest run` + `playwright test`); type check `npm run check`, lint `npm run lint`

| Criterion | Test(s) | File | Result |
|-----------|---------|------|--------|
| AC-1 | `returns the email of a valid Access JWT for this team and audience` | `src/lib/server/access-jwt.spec.ts` | ✅ pass |
| AC-1 | `creates a users row for a first-time email and puts the user on locals`; `reuses the existing users row on later requests` | `tests/integration/sign-in.test.ts` | ✅ pass |
| AC-1 | `lists no categories for a new user, so / shows the empty state` | `tests/integration/categories.test.ts` | ✅ pass |
| AC-1 | `a first-time user sees the empty state` (desktop, 375 px) | `tests/e2e/categories.e2e.ts` | ✅ pass |
| AC-2 | `trims surrounding whitespace and derives a lower-case name_key` | `src/lib/server/category-name.spec.ts` | ✅ pass |
| AC-2 | `creates "  Rain shell " as "Rain shell" and lists it on later loads`; `shows the category to the same user signing in again from another device`; `reuses the existing category when "rain shell " differs only in case and whitespace` | `tests/integration/categories.test.ts` | ✅ pass |
| AC-2, AC-3, AC-7 | `creates "Rain shell", keeps it after reload and opens it`; `shows the category on another device signed in as the same user` (desktop, 375 px) | `tests/e2e/categories.e2e.ts` | ✅ pass |
| AC-3 | `opens a category by id with its name` | `tests/integration/categories.test.ts` | ✅ pass |
| AC-4 (error) | `accepts a name of 1 / 60 characters`; `rejects an empty name / a whitespace-only name / a 61-character name with "Name must be 1–60 characters"` | `src/lib/server/category-name.spec.ts` | ✅ pass |
| AC-4 (error) | `rejects an empty name / a 61-character name with 422 …, saving nothing` | `tests/integration/categories.test.ts` | ✅ pass |
| AC-4 (error) | `rejects an empty name / a 61-character name inline with 422 and saves nothing`; `answers 422 to a plain form post with an empty name` | `tests/e2e/categories.e2e.ts` | ✅ pass |
| AC-5 (error) | `answers 401 without touching the database when a request with no JWT loads / / calls the create action`; `ignores the dev identity header outside a dev build`; `accepts the dev identity header in a dev build` | `tests/integration/sign-in.test.ts` | ✅ pass |
| AC-5 (error) | `rejects every token while the team domain or audience is not configured` | `src/lib/server/access-jwt.spec.ts` | ✅ pass |
| AC-5 (error) | `answers 401 to a request with no identity` | `tests/e2e/categories.e2e.ts` | ✅ pass |
| AC-6 (error) | `answers 404 for another user's category id, exactly as for an unknown id` | `tests/integration/categories.test.ts` | ✅ pass |
| AC-6 (error) | `shows the 404 page for another user's category, as for an unknown id` (incl. link home) | `tests/e2e/categories.e2e.ts` | ✅ pass |
| AC-7 | no-horizontal-scroll assertions in the create/open test, `phone-375` project (mutation-checked: a 500 px element makes it fail) | `tests/e2e/categories.e2e.ts` | ✅ pass |
| PRD §8.2 SQL check | `flags template interpolation / string concatenation / a variable holding built SQL / exec with interpolation`; `allows …`; `finds no unsafe SQL in src/` + `npm run test:sql` in CI | `scripts/check-sql.spec.ts` | ✅ pass |
| PRD §8.2 only email stored, no secrets | `users` holds only `id`, `email`, timestamps (`migrations/0001_init.sql`, asserted in `creates a users row …`); Access team domain / AUD are public config | `tests/integration/sign-in.test.ts` | ✅ pass |
| PRD §8.3 error logging | `logs a 5xx response with its route and status, without the body`; `does not log successful or client-error responses`; `logs an unexpected error with its route and status, without the request body`; `does not log app or framework errors below 500` | `src/lib/server/logging.spec.ts` | ✅ pass |
| PRD §8.3 Workers logs on | `observability: { enabled: true }` in `cloudflare.config.ts` | — | manual: confirm logs appear in the dashboard after the first deploy |
| PRD §8.2 Access app (Google IdP, 2-email allowlist, whole hostname) | — | — | manual: owner configures in Zero Trust (README → Deploy, steps 4–5), then demo step 1 and 4 |
| PRD §8.2 Dependabot alerts | — | — | manual: enable in GitHub settings once the repo is on GitHub (README step 7) |
| PRD §8.5 push to `main` deploys; tests before merge | CI workflow `.github/workflows/test.yml` | — | manual: connect Workers Builds (README step 3) and require the **Test** check on `main` |
| PRD §8.5 environments | local: `npm run dev` (workerd, local D1, dev header) ✅ | — | manual: production project created in step 2–3 |
| PRD §8.5 migrations only | `migrations/0001_init.sql`, `npm run db:migrate:local` / `db:migrate:remote` | — | ✅ (local applied; remote waits for the production D1) |
| PRD §8.5 free tier only | Workers, D1, Zero Trust free; no paid service or key added | — | manual: confirm no payment method is requested during setup |

**Code changed:** `cloudflare.config.ts`, `migrations/0001_init.sql`, `src/app.d.ts`, `src/hooks.server.ts`, `src/lib/server/{access-jwt,auth-handle,users,categories,category-name,logging}.ts`, `src/routes/{+layout.svelte,+page.svelte,+page.server.ts,+error.svelte}`, `src/routes/c/[categoryId]/{+page.svelte,+page.server.ts}`, `scripts/{check-sql,migrate}.ts`, `tests/{helpers,integration,e2e}/`, `vite.config.ts`, `playwright.config.ts`, `eslint.config.js`, `tsconfig.json`, `package.json`, `.github/workflows/test.yml`, `README.md`, `.gitignore`, `.prettierignore`.

**Decisions made while implementing:**
- **Toolchain is newer than the spec assumed.** Current SvelteKit 3 / adapter-cloudflare 10 / Vite 8 / Vitest 5 / Wrangler 4 need Node ≥ 22; the machine moved from Node 20 to Node 26 LTS (owner's choice). CI uses Node 26.
- **`cloudflare.config.ts` and the `cf` CLI instead of `wrangler.jsonc`.** Adapter 10 reads only `cloudflare.config.ts`. Migrations are applied with `cf d1 migrations apply` (wrapped in `npm run db:migrate:*`), which Cloudflare documents as wire-compatible with `wrangler d1 migrations apply` (same `d1_migrations` table). This is how the PRD §8.5 "applied with `wrangler d1 migrations apply`" item is met in practice.
- **Bindings come from `cloudflare:workers`, not `event.platform`.** Kit 3 + adapter 10 no longer pass `platform`. `hooks.server.ts` injects `env` into the auth handle, which puts `DB` on `locals.db` for routes; tests inject a Miniflare D1 the same way.
- **JWT verification:** `jose` *(assumed in the SPEC)*, RS256, issuer `https://<team domain>`, audience = AUD tag, keys from `/cdn-cgi/access/certs`. While `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD` are empty, every token is rejected (fail safe).
- **Dev header name `X-Dev-User-Email`** *(assumed in the SPEC)*, honoured only when `$app/env` `dev` is true. A manual check with `vite preview` of the production build returned 401 with the header; CQ-02 owns the automated test.
- **Emails are lower-cased** before the `users` lookup so the same Gmail address always maps to one user.
- **SQL check** *(assumed grep-based in the SPEC)*: a small parser that requires every `.prepare()` / `.exec()` argument to be a single string literal without `${}`; it runs in `npm run lint`, `npm run test:ci` and as a Vitest test.
- **D1 id placeholder:** `D1_DATABASE_ID` in `cloudflare.config.ts` is a placeholder UUID used for the local database until the production D1 is created; `db:migrate:remote` refuses to run against it.
- **No HTML `required`/`maxlength` on the name input**, so the server rule (and its 422) is what users hit, as AC-4 specifies.

**Follow-ups:**
- Owner: production setup in README → Deploy (create D1 and set its id, Workers Builds, Access app + Google + allowlist, team domain/AUD, Dependabot, branch protection), then run the Demo on production. The deploy command `npx cf deploy` comes from the adapter's scaffold output and is not yet verified against Workers Builds.
- The repo has no GitHub remote yet; CI and Dependabot start once it is pushed.
- A thrown server error is logged twice (once by `handleError` with the message, once by the 5xx response logger). Harmless; can be de-duplicated later.
- CQ-02 owns forged/expired/wrong-audience JWT tests and the automated dev-header-in-production test.

