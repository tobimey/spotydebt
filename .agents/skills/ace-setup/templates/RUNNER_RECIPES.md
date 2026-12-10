# Runner recipes

Templates for `/ace-setup cycle`. Copy only the workflows the user picks into `.github/workflows/`, or print the Cloud Agent / Local CLI rows directly in chat. Replace the CLI line with the user's agent CLI or official GitHub Action, keeping its flag that lets it run shell commands without a person approving each one.

## GitHub Actions

### PR review (`.github/workflows/ace-review.yml`)

```yaml
name: Ace PR Review

on:
  pull_request:
    types: [opened, ready_for_review]

permissions:
  contents: write
  pull-requests: write

jobs:
  review:
    if: github.event.pull_request.draft == false && github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.ref }}
          fetch-depth: 0

      - name: Set git identity
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

      - name: Run Ace review
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          ACE_MODEL: claude-sonnet-4-6
          PR_NUMBER: ${{ github.event.pull_request.number }}
        run: |
          # Replace with your agent CLI or official GitHub Action.
          claude -p --dangerously-skip-permissions "Run ace-review on pull request #${PR_NUMBER} and comment on it."
```

### Ticket worker (`.github/workflows/ace-work-ticket.yml`)

```yaml
name: Ace Ticket Worker

on:
  schedule:
    - cron: "0 */4 * * *"
  workflow_dispatch:

concurrency:
  group: ace-work-ticket
  cancel-in-progress: false

permissions:
  contents: write
  issues: write
  pull-requests: write

jobs:
  work-ticket:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Set git identity
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

      - name: Work next ready ticket
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          ACE_MODEL: claude-sonnet-4-6
        run: |
          # Replace with your agent CLI or official GitHub Action.
          claude -p --dangerously-skip-permissions "Run ace-work-ticket."
```

### Scheduled audit (`.github/workflows/ace-audit.yml`)

```yaml
name: Ace Scheduled Audit

on:
  schedule:
    - cron: "0 6 * * 1"
  workflow_dispatch:
    inputs:
      domain:
        description: "Audit domain (security, logic, performance, architecture, health)"
        default: "security"
        required: true

permissions:
  contents: read
  issues: write

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Run Ace audit
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          ACE_MODEL: claude-sonnet-4-6
          DOMAIN: ${{ inputs.domain || 'security' }}
        run: |
          # Replace with your agent CLI or official GitHub Action.
          claude -p --dangerously-skip-permissions "Run ace-audit ${DOMAIN}."
```

## Cloud agent UIs

| Job | Trigger | Prompt | Rule |
|---|---|---|---|
| PR review | PR opened or marked ready (same-repo PRs) | `Run ace-review on the pull request this run was started for and comment on it.` | Run once per PR, ideally on another model. |
| PR babysit | CI failed or review comment posted | `Run ace-babysit-pr on the pull request this run was started for.` | Stops when a person must decide. |
| Ticket worker | Schedule or `ace:ready` label | `Run ace-work-ticket.` | Concurrency 1. Add `Open the pull request as a draft.` for drafts. |
| Scheduled audit | Weekly schedule | `Run ace-audit <domain>.` | Domains: `security`, `logic`, `performance`, `architecture`, `health`, or a custom auditor. |

## Local CLI

Headless CLIs ask before shell commands, and nobody answers. Allow the commands Ace runs (git, gh, the verify checks) in the CLI's settings, or skip prompts inside a throwaway container or VM (`claude -p --dangerously-skip-permissions`, run as a non-root user).

- PR review: `codex exec "Run ace-review on pull request #12 and comment on it."`
- PR babysit (watch): `claude -p "Run ace-babysit-pr on PR #12 in watch mode."`
- Ticket worker: `claude -p "Run ace-work-ticket."`
- Audit: `claude -p "Run ace-audit security."`
