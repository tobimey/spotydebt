---
name: ace-plan
description: "Use when settling what to build before changing code: picking a product direction, judging a proposed change ('should we split X?'), prototyping a quick sketch to compare options, or resolving open material decisions into a plan or tickets. Skip for trivial, fully specified edits or bare opinion questions that propose no change."
---

# Ace plan

Settle **what** to build (decisions and behavior, not a code blueprint): **which** direction, **whether** a change is worth it, and **how** to build it. Follow [CONVENTIONS.md](../ace/shared/CONVENTIONS.md). Done means the How frontier is empty, the settled plan is summarized and saved (ticket, `ace/temporary-plans/`, or chat for `S` work), and the reply names `/ace-implement` as the next step. A run also ends when the user picks no direction, finishes a prototype, or stops after a verdict.

## Requires

- `ace-to-ticket`

## Constraints

- Start at the first open level. Prototype request ("prototype X", "try both layouts", "which is faster, A or B"): Prototype. No direction picked ("what should we build next", "where should X go"): [DIRECTION.md](DIRECTION.md). Proposed change: Whether. Settled premise (ready ticket or caller naming open decisions): How.
- Wait for the user at the end of each level.
- Write glossary terms only at Close, per "Docs". Write ADRs to `ace/adrs/`. Write to tickets only through `ace-to-ticket`, which also sets their state.

## Prototype

For a question only running code settles (or mid-plan when a How decision turns on running code):

1. Write the question and the result that settles it in two lines.
2. Build the smallest throwaway sketch on a throwaway branch or scratch folder (no tests, review, or coding standards).
3. Run each option the same way, report what you saw and the choice it points to, and delete the sketch unless the user wants to keep it.

## Whether

Judge the proposed change with facts you gather yourself: is the problem real and how big (measure when you can), does the change solve it and at what cost, and what is the cheapest alternative. Verdict: do it, do it differently (name how), or leave it. Give "do it" whenever facts support it.

When the message asks for an opinion ("what do you think") or the verdict is not "do it", state the facts and verdict in a few lines, then ask: plan as proposed, plan the alternative, or stop? Wait. Otherwise say "do it" in one line and continue to How.

## Ticket

With no ticket tracker (`ticket_tracker` unset and no `ace/TICKET_TRACKER.md`), skip all ticket steps. Work bigger than `S` with no ticket goes to `ace/temporary-plans/<slug>.md` at Close (`S` plans stay in chat).

When the message names a ticket, read it and its comments per `ace/TICKET_TRACKER.md` before round 1 and ask only what remains open. Otherwise skip asking for a ticket in round 1, and ask whether to link or open one in the final round only for `L`/`XL`, multi-window, or waiting work.

## How

Map only material decisions (behavior, UX, data shape, or public contracts) as a design tree. Pick sensible defaults for low-stakes reversible details and list them in one line; when no material decision is open, skip questions and go straight to Close.

Work the tree in rounds. Ask the entire ready frontier in one round using [QUESTIONS.md](../ace/shared/QUESTIONS.md), then wait. When a frontier question turns on running code, run Prototype and bring its result to the question. When it needs codebase or tool facts, dispatch a sub-agent and ask the user only for decisions while keeping independent questions moving.

In the last round, include only when relevant:
- **Glossary:** new terms noted, asking whether to add them (and which are core when `ace/GLOSSARY.md` exists).
- **Ticket:** if a tracker is configured, no ticket is known, and the work is `L`/`XL`, multi-window, or waiting.

On a fast-track request ("just build it", "go with your recommendations"), take recommended answers for open decisions, list them in one line, and jump to Close.

## Close

1. Summarize each settled decision and noted glossary term, and add approved terms per "Docs".
2. When `write_adrs` in `ace/config.json` is `true` (default `false`), write an ADR for each decision meeting [ADR.md](ADR.md) and name it.
3. When a ticket is known or chosen, run [ace-to-ticket](../ace-to-ticket/SKILL.md) (rewrite known ticket; pass single-ticket mode when asked). Else for work bigger than `S`, write `ace/temporary-plans/<slug>.md` and ensure `ace/temporary-plans/` is in `.gitignore`.
4. **Handoff:** Never run `ace-implement` yourself; only the user starts it. Follow `ace/CYCLE.md` or end with `Next: /ace-implement <ticket or plan path>` (in a fresh session for work bigger than `S`, sub-tickets, or waiting work).

## Docs

Note resolved terms for Close. At Close, add approved terms per [GLOSSARY.md](../ace/shared/contracts/GLOSSARY.md) (proposing `ace/GLOSSARY.md` when due). A run stopping before Close writes no term. Record decisions in conversation and ADRs, not the glossary.
