# `ace/TICKET_TRACKER.md`

Defines the sections a ticket tracker provides and how ticket states work.

| Section | What it holds | Used by |
|---|---|---|
| Ticket references | How a ticket is written in a commit, branch, or pull request body (`#123`, `ENG-123`) | `ace-review`, `ace-open-pr` |
| Read a ticket | How to read a ticket with its comments | `ace-review`, `ace-plan`, `ace-to-ticket`, `ace-explain` |
| Search tickets | How to search tickets by text | `ace-audit`, `ace-explain` |
| Open a ticket | How to open a ticket with title, body, type, and Risk in `needs-human` marked `ace-created`, plus Priority and Size when recorded | `ace-to-ticket` (`OPEN_TICKET.md`) |
| Update a ticket | How to change a ticket's title, body, type, Risk, and optional Priority and Size | `ace-to-ticket` |
| Sub-tickets and blocking | How to attach a sub-ticket to a parent and mark a blocker | `ace-to-ticket` |
| Ticket states | How the tracker shows `needs-human`, `ready`, and `working` | `ace-work-ticket`, the user |
| Find ready tickets | How to list open `ready` tickets with no open blockers, in work order | `ace-work-ticket` |
| Find working tickets | How to list open `working` tickets (to release claims from dead runs) | `ace-work-ticket` |
| Set a ticket state | How to move a ticket between states and read its state back | `ace-work-ticket` |
| Comment on a ticket | How to post a comment on a ticket and how to close one | `ace-work-ticket`, `ace-to-ticket` |

**Built-in GitHub Issues.** When `ticket_tracker` in `ace/config.json` is `github-issues`, Ace uses `GITHUB_ISSUES.md` for every section above unless `ace/TICKET_TRACKER.md` overrides that section. Without that key, `ace/TICKET_TRACKER.md` is the whole tracker.

**Default (no tracker).** Skip every ticket step except "Open a ticket", which writes title, type, Priority, Size, Risk, and body into the reply and offers `ace-setup tickets`. (Also on GitHub, because opening an issue by mistake can be public.)

## Ticket states

- **needs-human**: a person must look at the ticket. Every ticket an agent opens starts here, and `ace-work-ticket` moves a ticket here when it stops for a person.
- **ready**: an agent may work the ticket. Set by a person, or by `ace-to-ticket` when `autonomy.ready_approved_tickets` is `true` for a plan a person approved.
- **working**: `ace-work-ticket` claimed the ticket until a pull request merges and closes it. When no pull request is open and the claim comment is older than the 90-minute grace window (which protects an overlapping run), the next `ace-work-ticket` run moves it back to `needs-human` with a comment.

Tickets outside these states are outside the agent queue. The `ace-created` mark stays for good.
