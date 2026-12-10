---
name: ace-implement
description: "Use when implementing a settled plan, spec, ticket, or multi-step refactor (keeping behavior the same). Skip for trivial, fully specified one-line edits; use ace-fix for bugs."
---

# Implement

Implement a plan, spec, ticket, or refactor with the smallest change that does the job. Follow [CONVENTIONS.md](../ace/shared/CONVENTIONS.md). Done means each planned behavior works and has a test, nothing outside scope was built, coding standards and `ace-verify` pass, and any requested PR or review step finished.

## Requires

- `ace-plan`
- `ace-verify`
- `ace-open-pr`
- `ace-review`

## Approach

Aim for ambitious ideas, simple systems, and software that feels obvious.

- Question existing complexity; remove it when its reason no longer holds.
- Make the change easy, then make the easy change. Refactor first with tests green, then add behavior; keep the two steps apart.
- Across several layers, get one thin path working end to end first, then fill in the rest.

## Constraints

- **Small `S`-edit shortcut:** For a small, obvious change across one to a few files, edit directly, check `ace/CODING_STANDARDS.md`, run the checks in `ace/VERIFY.md`, and jump to step 6.
- Build only what the plan asks for; name anything else noticed in the summary.
- Fit in one pull request: stay under `pull_requests.max_added_lines` in `ace/config.json` (default `1000`, `0` is off). If the plan clearly needs more or nears the budget with work left, stop and propose where to cut, asking per [QUESTIONS.md](../ace/shared/QUESTIONS.md).
- Leave changes uncommitted unless the user asked to open a pull request.
- Look up facts in the code yourself. Ask only for open material decisions.
- Give each planned behavior and edge case a test at the public interface (focused unit tests only for tricky internal logic or legacy seams).
- Run only the coding-standards auditor on your own diff; leave spec, code, and custom auditors to `ace-review` (best on another model).
- When the plan contradicts a ticket, ADR (`ace/adrs/`), doc, or comment, follow the plan and update/delete contradicted docs or comments in the same change. For a contradicted ADR, set Status to `Superseded by <plan or ticket>` and leave the rest intact.

## Workflow

1. **Read inputs.** If the message names a ticket, read it and its comments per `ace/TICKET_TRACKER.md`. If it names a file in `ace/temporary-plans/`, read it as the plan. If open material decisions remain (behavior, UX, data shape, or public contracts), run [ace-plan](../ace-plan/SKILL.md) on them first (keep a named ticket as one ticket), then continue here; for low-stakes reversible details, state defaults in one line and proceed. List each planned behavior (for a refactor, the existing behaviors of the touched code).
2. **Design.** Pick the smallest shape that makes correct behavior unsurprising.
3. **Build in slices.** For each behavior:
   1. Write a test and run it (confirm failure first for bug fixes or non-trivial logic; confirm pass or reuse existing test for kept behavior).
   2. Write the least code that makes it pass.
   3. Clean up while tests stay green.

   Skip a test when there is no logic to test (layout, config, wiring) or when `ace/VERIFY.md` (and touched package verify files) has no test command; name skipped tests in the summary.
4. **Standards auditor.** Scan the diff per Before scanning, Find, and Drop in [STANDARDS.md](../ace/shared/auditors/STANDARDS.md) and fix each finding without changing behavior.
5. **Verify.** Follow [ace-verify](../ace-verify/SKILL.md), which fixes failures within its retry caps. When it stops on a cap, report what failed in Finish and open no pull request.
6. **Finish.** Give one short summary (what changed, plus skipped tests, fixed standards breaks, omissions, or verify notes). When `ace-fix` or `ace-garden` called you, stop here: the caller finishes. Otherwise, if the user asked to ship or open a pull request, run [ace-open-pr](../ace-open-pr/SKILL.md). If they asked to review it, run [ace-review](../ace-review/SKILL.md) (subject to `review.require_other_model`). Otherwise follow `ace/CYCLE.md` or end with `Next: /ace-open-pr, or /ace-review (best on another model)`.
