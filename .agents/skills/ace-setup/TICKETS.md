# Tickets module (`tickets`)

Connects Ace to the project's ticket tracker in two steps (plus one follow-up only when picking a GitHub Project).

## Step 1 of 2 · 🎫 Choose your ticket tracker

Inspect the git remote silently so you know whether the repo is on GitHub.

- **Why:** Connects Ace to your tracker so plans, audits, and autonomous runs can read and create tickets directly instead of printing them in chat.
- **Question:** Where do tickets live for this project? **A)** GitHub Issues (built-in support via `gh` CLI) · **B)** Linear · **C)** Jira · **D)** Another tracker (name it)
- **Recommend:** **A)** when this repo is on GitHub (otherwise pick the tracker your team uses).

## Path A: GitHub Issues

### Step 2 of 2 · 🏷️ GitHub Issues setup

Ask all 3 questions together in one step card (numbered `1` to `3` per [QUESTIONS.md](../ace/shared/QUESTIONS.md)).

- **Why:** Enables `ticket_tracker: "github-issues"` in `ace/config.json` and sets up labels, optional assignee, and optional GitHub Project fields.
- **Questions:**
  1. **Labels**: Create the 4 Ace labels (`ace-created`, `ace:needs-human`, `ace:ready`, `ace:working`) via `gh label create`? **A)** Yes, enable and create labels · **B)** Skip creating labels (only update `ace/config.json`). Recommend **A**.
  2. **Default assignee**: Assign new tickets automatically? **A)** Leave unassigned · **B)** Assign to `<gh api user --jq .login>` (or another username). Recommend **A**.
  3. **GitHub Project**: Connect a GitHub Project for Priority and Size fields? **A)** Skip for now · **B)** Pick a GitHub Project. Recommend **A**.
- **On confirm:**
  - Create `ace/config.json` from [templates/config.json](templates/config.json) (setting `<SCHEMA>` per [SETTINGS.md](SETTINGS.md)) if missing, set `"ticket_tracker": "github-issues"`, and run `gh label create` for the 4 labels unless skipped.
  - On 2B, write `ace/TICKET_TRACKER.md` with a `Defaults` section naming the assignee.
  - On 3B, run `gh project list --owner OWNER`, ask which project in one follow-up turn, find its single-select Priority and Size fields with `gh project field-list NUMBER --owner OWNER --format json` (omitting missing fields), fill `<PROJECT_OWNER>`, `<PROJECT_NUMBER>`, `<PRIORITY_FIELD>`, and `<SIZE_FIELD>` in [templates/GITHUB_PROJECT_FIELDS.md](templates/GITHUB_PROJECT_FIELDS.md), preview, and append that template section to `ace/TICKET_TRACKER.md` (creating it if missing).

## Path B: Another tracker

Inspect available MCP tools, CLIs, or APIs silently. Draft the tracker instructions following every section in [TICKET_TRACKER.md](../ace/shared/contracts/TICKET_TRACKER.md), using [GITHUB_ISSUES.md](../ace/shared/github/GITHUB_ISSUES.md) as the model. Leave `ticket_tracker` out of `ace/config.json`.

### Step 2 of 2 · 🔌 Confirm `<tracker>` setup

- **Why:** Saves how Ace reads, searches, opens, and updates tickets in `<tracker>` so every skill uses the same workflow.
- **What I found:** **Connection:** <MCP server / CLI / API> · **States:** <how `needs-human`, `ready`, and `working` map in `<tracker>`> · **File:** `ace/TICKET_TRACKER.md`
- **Question:** Save this ticket tracker configuration? **A)** Yes, save · **B)** Adjust something (tell me what to change)
- **Recommend:** **A)** You can refine `ace/TICKET_TRACKER.md` anytime.

## Finish

Print a short `🎉 Tickets ready!` summary (or continue to the next module in `full`).
