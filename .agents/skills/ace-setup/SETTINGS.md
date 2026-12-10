# Settings module (`settings`)

Configures `ace/config.json` in two steps (grouped questions, then save). All keys, values, and defaults come from [config.schema.json](config.schema.json).

## Step 1 of 2 · ⚙️ Project settings

Ask all 5 questions together in one step card (numbered `1` to `5` per [QUESTIONS.md](../ace/shared/QUESTIONS.md)). Tell the user they can reply `"save defaults"` to write defaults directly, or answer only what they want to change (such as `"1C, 4B"`).

- **Why:** Sets how much Ace fixes or automates on its own, how it talks to you, review and PR guardrails, and whether planning records ADRs.
- **Questions:**
  1. **Review & babysit auto-fixes (`autonomy.review_fixes`)**: **A)** `none` (report only) · **B)** `obvious` (default: fix issues with one clearly right fix; interactive reviews still stay read-only and offer fixes) · **C)** `reasonable` (also pick a fix when several are reasonable). Recommend **B**.
  2. **Ticket automation (`autonomy.ready_approved_tickets`, `autonomy.close_rejected_tickets`)**: **A)** Both `false` (default: you set tickets ready and review rejected ones) · **B)** Auto-ready approved plan tickets only (`ready_approved_tickets: true`) · **C)** Auto-ready approved plan tickets and auto-close rejected tickets (both `true`) · **D)** Set each boolean separately. Recommend **A**. (When `ready_approved_tickets` is `true` and a ready label triggers `ace-work-ticket`, note that approved plan tickets go straight to a PR with no person in between; audit tickets still wait.)
  3. **Communication style (`communication`)**: **A)** `code` (default: files, lines, symbols) · **B)** `product` (user-facing behavior and flows). Recommend **A**.
  4. **Reviews & PRs (`review.require_other_model`, `pull_requests.draft`, `pull_requests.max_added_lines`)**: **A)** Defaults (`require_other_model: false`, `draft: false`, `max_added_lines: 1000`) · **B)** Require another model for reviews (`require_other_model: true`) · **C)** Open PRs as drafts (`draft: true`) · **D)** Custom PR line limit (number, or `0` for off). Recommend **A**.
  5. **Architecture decision records (`write_adrs`)**: **A)** `false` (default: skip ADRs) · **B)** `true` (save hard-to-reverse trade-offs in `ace/adrs/`). Recommend **A**.

## Step 2 of 2 · ✅ Save settings

Resolve `<SCHEMA>`: `../.agents/skills/ace-setup/config.schema.json` if present, else `../.claude/skills/ace-setup/config.schema.json`, else the `$id` in [config.schema.json](config.schema.json). Keep any existing `ticket_tracker`. Skip asking if Step 1 already confirmed saving.

- **Why:** Writes your preferences to `ace/config.json`. Any omitted setting uses its default automatically.
- **Summary:** **autonomy:** `review_fixes: <v>`, `ready_approved_tickets: <v>`, `close_rejected_tickets: <v>` · **communication:** `<v>` · **review.require_other_model:** `<v>` · **pull_requests:** `draft: <v>`, `max_added_lines: <v>` · **write_adrs:** `<v>` · **File:** `ace/config.json`
- **Question:** Save these settings? **A)** Yes, save `ace/config.json` · **B)** Change a setting first
- **Recommend:** **A)** You can edit `ace/config.json` anytime with schema autocomplete.
- **On confirm:** write `ace/config.json` from [templates/config.json](templates/config.json) with the confirmed values and `<SCHEMA>`. When `communication` is `"product"`, add `- Speak in user-facing behavior, flows, and glossary terms; omit file paths, symbols, and code unless asked.` to the `## Ace` block in the root agents file (and remove that line when set back to `"code"`). Then print a one-line `🎉 Settings saved!` (or advance to the next module in `full`).
