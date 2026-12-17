# Gear Tracker

A private web app for researching outdoor gear: categories, wishlist candidates and owned gear.
SvelteKit on Cloudflare Workers with D1, behind Cloudflare Access (Google sign-in, two allowed Gmail addresses).
Planning docs live in [`docs/`](docs/): the PRD, the grilled requirements, the [backlog](docs/backlog.md) and one spec per story.

```
Browser ──> Cloudflare Access (Google SSO, 2-email allowlist)
              └─> SvelteKit on Cloudflare Workers (UI + server routes, JWT verify)
                    └─> D1 (SQLite)
```

## Local setup

Requires **Node 24 or newer** (developed on Node 26 LTS).

```sh
npm install
npx playwright install chromium   # once, for the end-to-end tests
npm run dev                       # applies local D1 migrations, then starts vite dev on http://localhost:5173
```

`npm run dev` runs the app in `workerd` through the Cloudflare Vite plugin, with a local D1 database kept in
`.cloudflare/state/` (gitignored). Delete that folder to start from an empty database.

### Signing in locally: the dev identity header

Locally there is no Cloudflare Access in front of the app, so every request without an identity gets `401`.
In dev builds only (`vite dev`), the app accepts the header `X-Dev-User-Email` in place of the Access JWT:

```sh
curl -H "X-Dev-User-Email: you@gmail.com" http://localhost:5173/
```

In a browser, add the header with an extension such as ModHeader. Production builds ignore the header
(checked by the `dev` flag from `$app/env`, which is `false` in `vite build`).

## Tests

| Command             | What it runs                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run test:ci`   | everything CI runs: SQL check, unit + integration (Vitest), end-to-end (Playwright)                    |
| `npm run test:unit` | Vitest in watch mode: unit tests (`src/**/*.spec.ts`) and integration tests (`tests/integration`)      |
| `npm run test:e2e`  | Playwright against `vite dev` at desktop width and 375 px, signed in with the dev header (`tests/e2e`) |
| `npm run test:sql`  | fails if any `.prepare()` / `.exec()` call builds SQL by concatenation or interpolation (PRD §8.2)     |
| `npm run check`     | TypeScript and Svelte type check                                                                       |
| `npm run lint`      | Prettier, ESLint and the SQL check                                                                     |

Integration tests run the real server hooks and route handlers against an in-memory D1 (Miniflare/workerd) with
every migration in `migrations/` applied, and sign requests with a locally generated Access key pair.
Tests are tagged with the story and criterion they prove, e.g. `// CQ-01 AC-4`.

GitHub Actions runs the type check, lint and `test:ci` on every pull request and push to `main`
([`.github/workflows/test.yml`](.github/workflows/test.yml)).

## Database migrations

The schema changes only through numbered SQL files in [`migrations/`](migrations/) (spec §7).

```sh
npx cf d1 migrations create <description>   # new empty migration file
npm run db:migrate:local                    # apply to the local D1 (also run by npm run dev)
npm run db:migrate:remote                   # apply to the production D1 (before deploying a schema change)
```

Any migration that drops or rewrites data needs the owner's sign-off first (spec §10, R8).

## Deploy

Pushing to `main` deploys through Cloudflare's Git integration (Workers Builds). Everything used is on
Cloudflare's free plans (Workers, D1, Zero Trust up to 50 users), so no payment method is needed.

### One-time production setup

1. **Cloudflare login:** `npx cf auth login`.
2. **Production database:** `npx cf d1 create --name gear-tracker`, then put the returned id in `D1_DATABASE_ID` in
   [`cloudflare.config.ts`](cloudflare.config.ts) and run `npm run db:migrate:remote`.
3. **Worker:** in the Cloudflare dashboard, _Workers & Pages → Create → Import a repository_, pick this repo.
   Build command `npm run build`, deploy command `npx cf deploy`, production branch `main`.
   The default hostname is `gear-tracker.<account>.workers.dev` unless a custom domain is chosen (OQ-5).
4. **Access:** in _Zero Trust → Settings → Authentication_, add **Google** as a login method. Then
   _Access → Applications → Add → Self-hosted_, covering the **whole** production hostname, with one _Allow_
   policy whose _Include_ rule is _Emails_ = the two Gmail addresses. Also turn on Access for the
   `workers.dev` and preview URLs (Worker → _Settings → Domains & Routes_), so no hostname bypasses the gate.
5. **Access config in the app:** copy the team domain (`<team>.cloudflareaccess.com`) and the application's
   **AUD tag** into `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in `cloudflare.config.ts`. These are public
   identifiers, not secrets. Until both are set, the app answers `401` to every request.
6. **Logs:** `observability.enabled` in `cloudflare.config.ts` turns on Workers Logs. Server errors are
   logged as one JSON line with method, route and status, never with request or response bodies.
7. **GitHub:** in _Settings → Code security_, enable **Dependabot alerts**. In _Settings → Branches_, protect
   `main` and require the **Test** check to pass before merging.

### Rollback

Roll back to the previous deployment in the Cloudflare dashboard (Worker → _Deployments_). For data, use
D1 Time Travel (point-in-time restore, 7 days on the free plan).

## Project layout

```
cloudflare.config.ts        Worker name, D1 binding, Access config, logs
migrations/                 D1 schema, applied in order
src/hooks.server.ts         auth (Access JWT or dev header) + error logging for every request
src/lib/server/             access-jwt, auth-handle, users, categories, category-name, logging
src/routes/                 /  (categories),  /c/[categoryId]  (one category), +error.svelte
scripts/                    check-sql.ts (SQL parameterisation check), migrate.ts
tests/integration/          server hooks and routes against Miniflare D1
tests/e2e/                  Playwright, desktop and 375 px
```
