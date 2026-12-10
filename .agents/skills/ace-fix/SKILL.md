---
name: ace-fix
description: "Use when fixing or investigating a bug (something behaves wrong) or a performance problem (works right but too slow; bug beats perf when both apply). Skip for trivial, fully specified one-line typos or dictated edits."
---

# Ace fix

Diagnose and fix a bug or performance problem. Follow [CONVENTIONS.md](../ace/shared/CONVENTIONS.md). Done means the cause is fixed with a regression test (or measured speedup), coding standards and `ace-verify` pass, and any requested PR or review step finished.

## Requires

- `ace-implement`
- `ace-verify`
- `ace-open-pr`
- `ace-review`

## Constraints

- **Read-only on bare reports:** When the message only reports a symptom ("login is broken", "search is slow") without asking to fix it, find the cause (or measure it), propose the fix, and offer to apply it per [QUESTIONS.md](../ace/shared/QUESTIONS.md) without editing product files.
- **Bug vs perf:** When something both behaves wrong and is slow, fix the bug first. When it works right and is too slow, follow [PERF.md](PERF.md).
- **Small `S` fix shortcut:** When the root cause and fix are obvious across one to a few files, write a failing regression test first (skip only with no seam, naming why), apply the fix directly, check `ace/CODING_STANDARDS.md`, run the checks in `ace/VERIFY.md`, and jump to Finish.
- **Quick fix shortcut:** On `"quick fix ..."` with a clear root cause, run [DIAGNOSE.md](DIAGNOSE.md) without its steps 2 to 4 (as it says), then go to Step 2.

## Workflow

1. **Find the cause:**
   - If the problem is slowness with correct results, follow [PERF.md](PERF.md) and then jump to Finish.
   - If the root cause is clear from the report, error, or code, skip diagnosis.
   - Otherwise follow [DIAGNOSE.md](DIAGNOSE.md). If no loop goes red, report what it tried and stop.
2. **Fix with a regression test:** Run [ace-implement](../ace-implement/SKILL.md) with the cause or diagnosis as the plan. Start with a failing regression test at the diagnosed or public seam (skip only with no seam, and say why).
3. **Finish:**
   - If the user asked to open a pull request or ship, run [ace-open-pr](../ace-open-pr/SKILL.md).
   - If the user asked to review it, run [ace-review](../ace-review/SKILL.md) (subject to `review.require_other_model`).
   - Otherwise follow `ace/CYCLE.md` (Build section) or end with one `Next:` line (such as `Next: /ace-open-pr, or /ace-review (best on another model)`).
