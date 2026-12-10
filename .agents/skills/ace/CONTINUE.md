# Continue

Finds where the work stands and names the next `/ace-*` skill.

## State table

Place the work in the first row that matches:

| State | Next |
|---|---|
| An idea with open decisions, and no spec ticket | `/ace-plan` |
| A spec ticket too big for one change, with no sub-tickets | `/ace-to-ticket` with that ticket |
| A ticket in the needs-human state | A person reads it and its comments, then sets it ready or closes it |
| A ticket in the working state with no open pull request | Its run stopped. A later `/ace-work-ticket` run moves it to needs-human, as the working state in [TICKET_TRACKER.md](shared/contracts/TICKET_TRACKER.md) says, or a person moves it now |
| A ticket with no branch and no pull request | `/ace-implement` (or `/ace-fix` for a bug or slowness) |
| Local changes, or a branch with no pull request | `/ace-open-pr`, then `/ace-review`, best with a model other than the one that built the change |
| An open pull request with failing checks, merge conflicts, or review comments with no reply | `/ace-babysit-pr` |
| An open pull request with no `<!-- ace-review -->` comment | `/ace-review`, best with a model other than the one that built the change |
| An open pull request with an `<!-- ace-review -->` comment | A person marks a draft ready, then merges, or asks for another review. Name its Merge Danger from the description. |
| A merged pull request | Done. Offer a retro with `/ace-optimize-factory` when the work went badly. |
| No ticket, pull request, or local change | `/ace-plan`, starting with no direction |

## Workflow

1. Find the work: the ticket or pull request the message names, else the pull request for the current branch per [GITHUB_PR.md](shared/github/GITHUB_PR.md), else the local diff.
2. Place it in the state table.
3. Say the state and the next step in two plain lines. Run the matching skill once the user agrees.
