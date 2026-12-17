# CQ-XX: <Story title — a user-visible outcome, verb first>

| Field | Value |
|-------|-------|
| **Status** | Todo |
| **Type** | Story <!-- or Enabler: only when the work can't ride inside a user-facing slice; say why under Context --> |
| **Priority** | Must <!-- Must / Should / Could, from PRD §6 --> |
| **Size** | M <!-- S (≤1 day) / M (2 days) / L (3 days). Bigger than L means split it --> |
| **Feature** | F-# <feature name> (PRD §6) |
| **Depends on** | CQ-.. <!-- or "none". Only stories whose code, data or interface this one needs --> |
| **Blocks** | CQ-.. <!-- or "none". Mirror of other stories' "Depends on" --> |
| **Source** | `docs/<name>-PRD.md` · `docs/<name>-grilled.md` |

## User story

As a **<persona from PRD §3>**, I want **<capability>**, so that **<outcome>**.

## Context

<!-- 2–4 sentences: why this slice exists, what is already in place from its dependencies, and what is newly possible once it's done. For an Enabler, explain why it couldn't be part of a user-facing slice. -->

## Scope

### In scope
- …

### Out of scope
- … → CQ-.. <!-- name the story that covers it, or "not planned" / "later release" -->

## Slice through the stack

<!-- What changes in each layer for this slice only. Drop layers it doesn't touch. -->

| Layer | Change |
|-------|--------|
| UI | … |
| API / interface | … (see `<grilled file>` §8 Interfaces) |
| Logic | … |
| Data | … (see `<grilled file>` §7 Data model) |
| Infra / config | … |

## Acceptance criteria

<!-- 3–8 testable criteria with concrete values. Include the unhappy paths this slice owns. -->

- [ ] **AC-1:** Given …, when …, then ….
- [ ] **AC-2:** Given …, when …, then ….
- [ ] **AC-3 (error):** Given …, when …, then the user sees … and ….

## Production readiness owned by this story

<!-- Only the PRD §8 items this slice delivers. Drop the section if none. -->

- [ ] … (PRD §8.x)

## Test plan

- **Unit:** …
- **Integration / API:** …
- **End-to-end:** … <!-- which AC each test proves -->

## Technical notes

<!-- Decisions that constrain the implementation (AD-#), edge cases from the spec's error-handling section, gotchas. Mark anything not in the PRD or spec as (assumed). -->

- Follows AD-#: …

## Demo

<!-- How to show this working in about two minutes: the steps a reviewer follows and what they should see. -->

1. …

## Traceability

| PRD / spec item | Coverage in this story |
|-----------------|------------------------|
| F-# <feature> | partial: <which part> |
| FR-# | full / partial (AC-1, AC-2) |
| PRD §8.x <criterion> | full |

## Definition of done

- [ ] All acceptance criteria pass in automated tests
- [ ] Code reviewed and merged to the main branch
- [ ] Deployed to staging and the demo above works there
- [ ] Production-readiness items above are checked off
- [ ] Docs updated where behaviour changed
- [ ] Status set to `Done` here and in `docs/backlog.md`
