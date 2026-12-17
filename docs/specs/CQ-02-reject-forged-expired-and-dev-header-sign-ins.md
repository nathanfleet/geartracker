# CQ-02: Reject forged, expired and dev-header sign-ins

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story |
| **Priority** | Must |
| **Size** | S |
| **Feature** | F-1 Sign-in and private data (PRD §6) |
| **Depends on** | CQ-01 |
| **Blocks** | CQ-14 |
| **Source** | `docs/PRD.md` · `docs/REQUIREMENTS-grilled.md` |

## User story

As the **Owner**, I want **the app itself to refuse any request whose Access token is forged, expired or meant for another app, and to ignore the dev identity header in production**, so that **a misconfigured or bypassed Access gate still can't expose my or my brother's data**.

## Context

CQ-01 verifies the Access JWT and rejects a missing one. This slice proves the verification is strict for every failure mode (PRD §8.2, §11 risk "Access JWT verification misconfigured") and closes the dev-only identity shortcut in production builds. It also puts preview hostnames behind Access.

## Scope

### In scope
- Tests and any fixes so that signature, audience, issuer and expiry are all checked.
- Production build ignores (and logs as a warning) the dev identity header.
- Access application also covers preview deployment hostnames, if previews are enabled.
- One manual check against production that a request straight to the origin without a JWT gets `401`.

### Out of scope
- Per-route isolation tests for wishlist, owned, compare, export and import → each owning story (CQ-03, CQ-05, CQ-07, CQ-08, CQ-10, CQ-11/12); final sweep → CQ-14

## Slice through the stack

| Layer | Change |
|-------|--------|
| Logic | `hooks.server.ts` auth hardening: check `aud` = configured AUD tag, `iss` = team domain, `exp`/`nbf`, RS256 signature against Access certs; dev header honoured only when `DEV_AUTH=1` in a dev build |
| Infra / config | Access app includes preview hostnames *(if any)*; production env has no `DEV_AUTH` |

## Acceptance criteria

- [ ] **AC-1 (error):** Given a request with `Cf-Access-Jwt-Assertion: not-a-jwt`, then the response is `401` and no row is read or written.
- [ ] **AC-2 (error):** Given a well-formed JWT signed by a key not in the Access certs, then the response is `401`.
- [ ] **AC-3 (error):** Given a validly signed JWT whose `aud` is a different application's AUD tag, then the response is `401`.
- [ ] **AC-4 (error):** Given a validly signed JWT whose `exp` is 1 minute in the past, then the response is `401`.
- [ ] **AC-5 (error):** Given a production build and a request with only the dev identity header set to `owner@gmail.com`, then the response is `401` and no `users` row is created.
- [ ] **AC-6:** Given a validly signed, unexpired JWT with the right `aud` for `brother@gmail.com`, then the request succeeds as the brother and sees only his own (empty) category list.

## Production readiness owned by this story

- [ ] App verifies JWT signature, audience and expiry on every request; tests for missing, malformed, wrong-audience and expired tokens (PRD §8.2)
- [ ] Dev-only identity header ignored in production; test confirms (PRD §8.2)
- [ ] Preview hostnames, if any, are behind Access (PRD §8.2, §8.5)

## Test plan

- **Unit:** token verifier with a test key pair and mocked JWKS: malformed, wrong key, wrong `aud`, expired, valid (AC-1 – AC-4, AC-6).
- **Integration / API:** Miniflare with production-mode env: dev header → `401`, no DB write (AC-5); valid brother token → own data only (AC-6).
- **End-to-end:** none; one manual production check recorded in the PR.

## Technical notes

- Follows AD-2: identity is trusted only after verification, so a gate bypass fails safe.
- Cache the JWKS in memory per isolate with a short TTL *(assumed)*; a key fetch failure must return `401`/`503`, never "allow".
- Allow ~60 s clock skew on `exp`/`nbf` *(assumed)*.

## Demo

1. Run the auth test suite; show the five failure cases each returning `401`.
2. Against production, `curl -i -H "X-Dev-User-Email: owner@gmail.com" <origin>` → `401`.

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-1 Sign-in and private data | partial: JWT hardening, dev-header lock-out |
| FR-1 | partial (AC-1 – AC-6: invalid JWT → `401`) |
| AD-2 | full (app-side verification) |
| PRD §8.2 JWT verification tests | full |
| PRD §8.2 dev header ignored in production | full |
| PRD §8.2 Access covers preview hostnames | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to production and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
