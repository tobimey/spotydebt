---
name: ace-setup
description: Guides the user step by step through setting up Ace in a project (core setup, full setup, or named modules such as tickets or standards), or updates an existing setup after an Ace update.
disable-model-invocation: true
---

# Ace Setup

Guide the user step by step through setting up Ace in this project. Core setup turns on interactive chat and verification; optional modules customize chat & reviews (`standards`, `settings`) or add tickets & automation (`tickets`, `cycle`).

Done means every step of the chosen run finished, every written file has no `<PLACEHOLDER>` left, and the user received the final summary.

## Step-by-step experience

Follow these rules on every turn of setup:

1. **One step at a time**: silently inspect the project first, print the step card, wait for the user's reply, then apply the confirmed change and advance. Group related independent questions into one step card (numbered `1`, `2`, `3`, like `ace-plan`), and split turns when a later step depends on an answer or previews files.
2. **Use the step card**: print each step's heading, **Why**, and summary label (`·`-separated items) using the guide's wording and project `<slots>`, then ask its decision(s) per [QUESTIONS.md](../ace/shared/QUESTIONS.md) (numbered when grouped; keep emojis in native question tools where supported). Omit `of <Y>` while the total depends on an answer.

   ```markdown
   ### <emoji> Step <X> of <Y> · <Title>

   **Why:** <one or two short sentences>

   **<summary label>:**
   - <one compact bullet per item>

   **❓ 1 - <Question>**

   - **A)** <option>
   - **B)** <option>

   ➡️ <recommendation>
   ```
3. **No internal jargon**: keep internal Ace terms (such as "adapter", "contract", or "provider") and internal skill paths out of chat replies. Name only the project files being created or updated.
4. **Fast-track on request**: when the user asks to use defaults, run automatically, or skip confirmations, write the remaining drafts directly and show one compact final recap.

## Pick the run

Load only the sibling file(s) needed for this run:

- **No argument, no `ace/`**: core setup. Load [CORE.md](CORE.md) for Steps 1 to 4, then stop with tailored starter prompts.
- **Module name(s) or `full`**: run requested modules in table order (`full` first runs each [CORE.md](CORE.md) step whose files are missing or incomplete, then remaining modules).
- **No argument, existing `ace/`**: update after an Ace update. Load [UPDATE.md](UPDATE.md).

| Group | Module | Guide | Writes | Unlocks |
|---|---|---|---|---|
| Customize chat & reviews | `standards` | [STANDARDS.md](STANDARDS.md) | `ace/CODING_STANDARDS.md` | Project coding rules, trust boundaries, accepted risks |
| Customize chat & reviews | `settings` | [SETTINGS.md](SETTINGS.md) | `ace/config.json` | `autonomy`, `communication`, `review`, `pull_requests`, `write_adrs` |
| Tickets & automation | `tickets` | [TICKETS.md](TICKETS.md) | `ticket_tracker`, labels, or `ace/TICKET_TRACKER.md` | Tickets, `ace-audit`, `ace-work-ticket`, spec auditor |
| Tickets & automation | `cycle` | [CYCLE.md](CYCLE.md) | `ace/CYCLE.md`, optional workflows | Automated runners (CI, schedules, cloud agents) |

## Constraints

- Keep `AGENTS.md` and `CLAUDE.md` at the repo root, and project config in `ace/` (move any stray root `VERIFY.md` there).
- In a monorepo, packages with their own checks or app get `PACKAGE/ace/VERIFY.md` (and `PACKAGE/ace/CODING_STANDARDS.md` when they have package-specific rules; root coding standards win on conflict).
- Preserve existing content in files; add only what is missing or confirmed.
- Write only files for the chosen run; leave optional files absent so their defaults and [config.schema.json](config.schema.json) apply.
- Write every required section using the headings in [templates/](templates/) (and [TICKET_TRACKER.md](../ace/shared/contracts/TICKET_TRACKER.md) for custom trackers). For built-in GitHub Issues ([GITHUB_ISSUES.md](../ace/shared/github/GITHUB_ISSUES.md)), write only sections that differ.
- Ask for no tokens or secrets; write workflow files only when confirmed in `cycle`. Pull requests work on GitHub with no setup.
