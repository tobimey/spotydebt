---
name: ace-open-pr
description: Opens a pull request for the current work on GitHub.
disable-model-invocation: true
---

# Open pull request

Open a pull request on GitHub for the current work, per [GITHUB_PR.md](../ace/shared/github/GITHUB_PR.md). Done means the pull request exists with its ticket link, plan, and verify proposals in the body, and both URLs are handed back.

## Constraints

- Leave every merge to a person. Ace stops at an open pull request.
- Ship only this task's changes; ask before staging unrelated dirty or untracked files.
- Pull request title and commit title use conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `perf:`, `test:`.
- Pull request body: use the project's pull request template (`git ls-files | grep -iE '^(\.github/|docs/)?pull_request_template(\.md$|/)'`), picking the matching file in `PULL_REQUEST_TEMPLATE/`. Keep headings in order, fill each section, tick true checkboxes, and drop instruction comments. With no template, write `What changed` and `How it was verified`. Start it with the `Model:` line as [GITHUB_PR.md](../ace/shared/github/GITHUB_PR.md) says.
- Describe only what the diff changes, plus:
  - **Ticket**: name the ticket it closes in the form "Ticket references" in `ace/TICKET_TRACKER.md` gives, such as `Closes #42`.
  - **Verify file proposals**: copy each proposed line with its file path from `ace-verify` that the tree lacks, noting a person adds them. Place both in the fitting template section, or add `Proposed verify file changes` at the end.
  - **Plan**: when the work builds a plan file in `ace/temporary-plans/`, copy it into a `Plan` section at the end so reviews can check against it. Leave the file in place, uncommitted.
- Stay within the size budget: `pull_requests.max_added_lines` in `ace/config.json` (default `1000`, `0` is off). Count lines added against `DEFAULT_BRANCH`, including new files. Skip binary files, lockfiles, snapshots, and paths `git check-attr linguist-generated` marks as set. Past the budget, push nothing: give the count and propose where to cut, so each part stays green alone and fits the budget, such as by behavior, by package, or expand, migrate, contract. Push past it only when the user confirms.
- Push with a plain push and let every hook run.
- Label every pull request `ace-created`. Add other labels only when the caller asks.

## Steps

1. Check `git status`, `git diff`, `git log` against `DEFAULT_BRANCH`, and the current branch name.
2. Count the added lines, and stop past the size budget.
3. On `DEFAULT_BRANCH` or a detached HEAD, check out a short kebab-case branch from it. On any other branch, stay on it.
4. If the tree is dirty, stage only this task's files (stopping to ask when unrelated dirty or untracked files exist) and commit with the title line only.
5. `git push -u origin HEAD`
6. Create `ace-created` if missing (`gh label list --limit 200 --json name --jq '.[].name' | grep -qx ace-created`). Write the body to a temp file outside the repository and run `gh pr create --label ace-created --title "TITLE" --body-file FILE`, adding `--draft` when `pull_requests.draft` in `ace/config.json` is `true` (default `false`) or the caller asks for a draft, and omitting it when the caller says ready or publish.
7. Reply with both URLs, nothing more:

```
PR: <pr-url>
Branch: <https://github.com/<owner>/<repo>/tree/<branch>>
```
