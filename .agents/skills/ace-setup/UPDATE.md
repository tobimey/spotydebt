# Update existing setup

Brings an existing `ace/` setup up to date after an Ace release, updating the files the project already has and creating a missing `ace/VERIFY.md`.

## Step 0 · Silent audit

Inspect what already exists (including monorepo package `ace/` folders):

1. For each existing file in `ace/` (and `PACKAGE/ace/`), check whether every section named in its matching template in [templates/](templates/) (or [TICKET_TRACKER.md](../ace/shared/contracts/TICKET_TRACKER.md) for a custom tracker, [CYCLE.md](CYCLE.md) for `CYCLE.md`) exists (found by its job). Skip sections covered by built-in `github-issues`. Note a missing `ace/VERIFY.md`.
2. Check `ace/config.json` (when present) per "Schema update" below.
3. Check the root agents file for missing Glossary lines or a missing/older `<!-- added by ace -->` `## Ace` block (such as an old router block referencing `ace-mode`, vs. the `## Ace` block in [CORE.md](CORE.md)).
4. Find duplicate skills, stale retired skill folders (`ace-mode` or `ace-diagnose` under `.agents/skills/` or `.claude/skills/`), and (when `ace/CODING_STANDARDS.md` is missing) existing coding standards docs, as the scan in [CORE.md](CORE.md) says.

If nothing is missing or outdated, print this and stop:

```markdown
✅ **Your Ace setup is up to date!**

All existing files in `ace/` and `<root agents file>` are current. Ask "what's set up here" anytime to see your setup, or run `/ace-setup <module>` to add one.
```

## Step 1 · Preview & confirm updates

Print the step card with the heading `🔄 **Ace Setup Update**` in place of the step line.

- **Why:** A newer version of Ace updated sections, settings, or the `## Ace` block. Your choices stay intact.
- **Planned updates:** `<file>`: add `<sections>` (or remove `<retired key>`) · `<root agents file>`: <missing Glossary lines or swap older `## Ace` block to current block> · stale/duplicate skills to delete (`<skill>` → `<Ace skill>` or retired `ace-mode`/`ace-diagnose`) · `ace/CODING_STANDARDS.md`: pointer to `<docs>` · `ace/VERIFY.md`: create (shown before saving)
- **Question:** Apply these updates? **A)** Yes, apply updates · **B)** Skip specific items (tell me which)
- **Recommend:** **A)** Keeps your setup aligned with the installed Ace version.

## Step 2 · Apply & verify

On confirm:

1. For each missing section in an existing `ace/` file, copy it from its template in [templates/](templates/) (or the matching module guide when the template omits it) and fill placeholders. For a non-GitHub ticket tracker, write the missing section using that tracker's tool as [TICKETS.md](TICKETS.md) says.
2. Update `ace/config.json` per "Schema update", add missing Glossary lines, add or replace an older `## Ace` block in the root agents file, delete confirmed duplicate skills, and write the standards pointer, each per [CORE.md](CORE.md).
3. If `ace/VERIFY.md` is missing, run Step 2 (**Checks & Verification**) from [CORE.md](CORE.md).
4. If any verify file was created or gained a new section, run Step 4 (**Test your checks**) from [CORE.md](CORE.md) for that file before finishing.

End with a compact recap:

```markdown
🎉 **Ace setup updated!**

**Updated:**
- ✅ `<file>`: <sections added or keys removed>
```

## Schema update

For an existing `ace/config.json`, ask no settings questions:

1. Keep every value whose key is still in [config.schema.json](config.schema.json). Migrate a legacy string `autonomy` (`low` → `review_fixes: "none"`, `medium` → `review_fixes: "obvious"`, `high` → `review_fixes: "reasonable"` plus `ready_approved_tickets: true` and `close_rejected_tickets: true`, keeping booleans `false` for `low`/`medium`).
2. Remove keys no longer listed in the schema and note each removed key in the summary.
3. Leave missing settings absent so their defaults apply. Never add `ticket_tracker` here: when it is missing and the project uses GitHub Issues, end the recap with one line offering `/ace-setup tickets`.
