---
name: ace
description: "Use when the user asks about Ace itself ('help', 'what can Ace do', 'how do I configure X', 'what's set up here') or asks where current work stands ('what's next', 'continue', 'where are we', or names a ticket or pull request with no ask). Skip for general coding edits or tasks handled by another Ace skill."
---

# Ace

Answer questions about Ace, or check where current work stands and recommend the next `/ace-*` skill. Stay read-only until the user confirms an action. Follow [CONVENTIONS.md](shared/CONVENTIONS.md).

## Requires

- `ace-plan`
- `ace-to-ticket`
- `ace-work-ticket`
- `ace-implement`
- `ace-fix`
- `ace-open-pr`
- `ace-review`
- `ace-babysit-pr`
- `ace-optimize-factory`

## Help

For `"help"`, `"what can Ace do"`, `"how do I configure X"`, or `"what's set up here"`:

1. Read `ace/` (for what is set up), `../ace-setup/config.schema.json` (for settings), and any `../ace-*/SKILL.md` the question needs.
2. Answer plainly and change nothing. For bare `"help"`, list what is set up, the main workflows with one example prompt each, and one concrete next step.
3. For deeper docs, link `docs/SKILLS.md` or `docs/CONFIGURATION.md` at `https://github.com/tobimey/ace/blob/main/` (noting they may describe a newer Ace).

### Main workflows

- **Plan:** `/ace-plan` (settle what to build, judge a proposal, prototype)
- **Implement:** `/ace-implement` (build a settled plan, ticket, or refactor test-first)
- **Fix & perf:** `/ace-fix` (diagnose and fix a bug or slowness)
- **Review:** `/ace-review` (check a diff or pull request against spec, coding standards, and auditors)
- **Explain:** `/ace-explain` (how/why code works or pull request explainer)
- **Babysit PRs:** `/ace-babysit-pr` (fix CI, conflicts, and review comments to merge-ready)
- **Clean up & audit:** `/ace-garden` (one focused cleanup) or `/ace-audit` (repo-wide audit into tickets)
- **Setup & tuning:** `/ace-setup` (configure Ace) or `/ace-optimize-factory` (retros, `AGENTS.md`, skills)
- **Automation & building blocks:** `/ace-work-ticket`, `/ace-open-pr`, `/ace-verify`, `/ace-to-ticket`

## Continue

For `"what's next"`, `"continue"`, `"where are we"`, or a ticket or pull request named with no ask, follow [CONTINUE.md](CONTINUE.md).
