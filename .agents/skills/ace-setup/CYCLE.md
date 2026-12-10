# Cycle module (`cycle`)

Configures automated runners (GitHub Actions, cloud agents, or local CLIs) in `ace/CYCLE.md` in up to three steps, and optionally scaffolds GitHub Actions workflows from [templates/RUNNER_RECIPES.md](templates/RUNNER_RECIPES.md). Ask for no tokens or secrets.

## Step 1 of 3 · 🔄 Automated runners

- **Why:** Tells Ace where automated runs execute so Ace records the right triggers and gives you matching starter workflows or copy-paste prompts.
- **Question:** How will automated Ace runs start in this project? **A)** A person starts every run for now · **B)** GitHub Actions (optionally scaffold starter workflows) · **C)** Cloud agent UI (Cursor Cloud Agents, Codex Cloud, Claude Web, etc.) · **D)** Local CLI, cron, or another runner
- **Recommend:** **A)** Skip this until you want automated runs, or **B)** for the fastest turnkey CI setup.
- **On A:** leave `ace/CYCLE.md` absent, print `✅ All set! A person starts every run, so Ace will simply tell you the next step after each task.`, and stop (or continue in `full`).

## Step 2 of 3 · ⚡ Automated jobs, triggers & runner differences

Ask these questions together in one step card (numbered per [QUESTIONS.md](../ace/shared/QUESTIONS.md); include Question 3 only when Step 1 was **B**):

- **Why:** Picks which jobs run automatically, their triggers, and any runner constraints (fixed prompts, restricted tokens, or personal `gh` posting).
- **Supported jobs:** 🔍 **PR reviews** (once per PR) · 🛠️ **Ticket worker** (picks the next ready ticket) · 🛡️ **Audits** (files up to 3 tickets per domain) · 🩺 **PR babysit** (fixes CI and replies to comments)
- **Questions:**
  1. **Jobs & triggers**: **A)** PR reviews only (default: when a PR opens or is marked ready) · **B)** PR reviews + Ticket worker (default: PR open + every 4 hours) · **C)** Custom combination (name the jobs, audit domains, and triggers). Recommend **A**.
  2. **Runner environment differences**: Does your runner differ from a local run? **A)** No, runs like a local session · **B)** Yes (name which: **Target** for fixed prompts, **Limits** for branches/secrets/tokens, or **Posting** when `gh` acts as a person). Recommend **A**.
  3. *(GitHub Actions only)* **Scaffold workflows**: Write matching `.github/workflows/ace-*.yml` starter files from [templates/RUNNER_RECIPES.md](templates/RUNNER_RECIPES.md)? **A)** Yes, scaffold workflows · **B)** Skip, write `ace/CYCLE.md` only. Recommend **A**.

Handle triggered prerequisites cleanly (grouped if more than one applies):

- **PR reviews:** `Run ace-review on pull request #NUMBER and comment on it.` (once per PR, since `ace-babysit-pr` also pushes).
- **Ticket worker:** `Run ace-work-ticket.` (add `Open the pull request as a draft.` when the runner promotes drafts itself). Needs a ticket tracker (run [TICKETS.md](TICKETS.md) first if missing) and concurrency 1. Ask `autonomy.ready_approved_tickets` and `autonomy.close_rejected_tickets` per [SETTINGS.md](SETTINGS.md) if `autonomy` is unset in `ace/config.json`.
- **Audits:** ask which domains (`Run ace-audit DOMAIN.`). Needs a ticket tracker.
- **On 2B:** capture each named difference in a `Runners` subsection of `ace/CYCLE.md`, prefixing its prompts with `Runner: NAME.` (**Detect**: an env var or fact only that runner has, such as `GITHUB_ACTIONS=true`, so sessions started there by hand match too; **Target**, **Limits**, plus any overridden job such as "Comment on a pull request").

## Step 3 of 3 · ✅ Save automated cycle

- **Why:** Writes `ace/CYCLE.md` (and any confirmed GitHub Actions workflows) so Ace coordinates hand-offs cleanly.
- **Summary:** **Runner:** <choice> · **Automated runs:** <jobs + triggers> · **Runner overrides:** <summary or "None"> · **Files:** `ace/CYCLE.md` (plus `.github/workflows/ace-*.yml` when confirmed)
- **Question:** Save these files? **A)** Yes, save · **B)** Adjust something first
- **Recommend:** **A)** You can edit `ace/CYCLE.md` or the workflow files anytime.
- **On confirm:** write `ace/CYCLE.md` with sections `After Plan` / `After Build` / `After Review` / `After Audit` (what the runner needs when a workflow ends, when applicable), `Runs` (each trigger and prompt, prefixed with `Runner: NAME.` if it has a runner override), and `Runners` (one subsection per differing runner with Detect, Target, Limits, and any replaced job). If GitHub Actions scaffolding was confirmed, write the selected workflows from [templates/RUNNER_RECIPES.md](templates/RUNNER_RECIPES.md) (preserving existing files). If Cloud Agent UI or Local CLI was chosen, print the matching copy-paste triggers and prompts from [templates/RUNNER_RECIPES.md](templates/RUNNER_RECIPES.md). Check git tracking of `.agents/skills/`, `.claude/skills/`, and `skills-lock.json`.

Finish with this short checklist:

```markdown
🎉 **Automated cycle saved!**

**Before your first automated run, make sure your runner has:**
- 📦 Ace skills committed to git <("✅ Already tracked" | "⚠️ Please commit: <untracked paths>">
- 🔑 `git`, `bash`, `jq`, and `gh` (logged in), a git identity for commits, and your model provider API key (plus your ticket tracker CLI, if used)
- 🔓 Permission to run shell commands with nobody there to approve them (headless CLIs ask by default)
- 🏷️ Optional: `ACE_MODEL` env var set so comments show which model wrote them
- 🧠 Tip: use a different model for reviews than for implementation (`review.require_other_model` in `ace/config.json` enforces this)
```
