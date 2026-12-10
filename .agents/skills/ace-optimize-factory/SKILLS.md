# Skills

Create or edit one skill, the one the user named or asked for, so it does what the user needs, an agent can find it, and it spends as little context as possible. Done means the requested behaviour is an instruction the agent must follow, the skill passes the Checklist below, and the report is filled in.

## Constraints

- The user's request wins over a checklist pass. When they say X fails or is missing, make X work, then still pass the Checklist.
- On an edit, keep the skill's purpose, features, and voice, plus what the user asked for. Rewrite only where it is bloated or inconsistent.
- Keep the skill folder to agent files: `SKILL.md`, the files it links, `scripts/`, and `agents/openai.yaml`.

## Workflow

1. Locate. For an edit, use the skill the user named, attached, or has open, and search the project's and the user's skill folders if needed. Read `SKILL.md` and every file it links. For a new skill, use the folder the user names, or the folder that holds the project's other skills. Ask when several match.
2. Gate. Before writing, state:
   - **Job**: what the skill makes the agent do, as one verb
   - **Triggers**: when it loads, and whether it runs only when named
   - **Input**: what the caller passes, such as a pull request, a diff, a ticket, or a question
   - **Change**: what must start working, stop happening, or be added, quoting the user. "New skill" or "checklist only" when that is the ask.

   If any of these is unclear, ask and wait.
3. For a new skill, read the name and description of every installed skill. When one already does most of the job, stop and propose editing it instead. When the new skill needs a step another skill already does, call that skill.
4. For a requested change, find why the skill fails at X. Typical causes:
   - The instruction is missing, buried in a sibling file, or contradicted.
   - A fragile step has too much freedom and needs an exact command or a script.
   - Nothing loads the skill: its description misses how the user asks, or it runs only when named and nothing names or links it.
   - The agent is told to audit or report, but not to change behaviour.

   Write the smallest instruction or script that makes X the default path, as a step the agent must take.
5. Write. Edit surgically: the requested behaviour first, then each Checklist miss. Start a new skill from this skeleton, and drop Report when the skill hands nothing back:

   ```markdown
   ---
   name: <name>
   description: <what it does, plus when, unless it runs only when named>
   disable-model-invocation: true
   ---

   # <Title>

   <The goal. Done means ...>

   ## Constraints

   - <Scope and boundaries, each as the action to take.>

   ## Workflow

   1. <Step, as the action to take.>

   ## Report

   <The shape of what the skill hands back.>
   ```
6. Audit:
   1. Run the wording check from Steering text in [SKILL.md](SKILL.md) on the skill folder and fix each line.
   2. Score the skill against the Checklist and fix each miss.
   3. Dry run. Take one realistic input, read the skill as a fresh agent that has only these files, and walk every step. Fix each step where that agent would have to guess.
   4. Repeat until all three pass.
7. Report:

   ```
   Purpose: <one sentence>
   Triggers: <phrases, or "by name only">
   Requested: <X, "new skill", or "checklist only">
   Changed: <each file created or edited, and why>
   Left alone: <what you kept as it was, and why>
   Still unclear: <questions, or "none">
   ```

## Checklist

### Discovery

`name` and `description` are the only skill text loaded at startup. Without `disable-model-invocation`, they decide whether the body is read.

- `name`: lowercase, digits, hyphens; max 64 chars; matches the folder that holds `SKILL.md`.
- `description`: third person; max 1024 chars; no XML tags.
- With `disable-model-invocation: true`, the description is one line that says what the skill does.
- Without it, the description says what and when, and leaves the how to the body, so the agent reads the body. Use the words people actually say (slash name, domain nouns). A vague description, such as "helps with documents", fails to trigger.

### Frontmatter

- Set `disable-model-invocation: true` for a skill that runs only when named or loaded by another skill. Omit it for a skill that must load on its own.
- With that field, add `agents/openai.yaml` next to `SKILL.md` with `policy:` / `allow_implicit_invocation: false`, so Codex keeps it manual. Remove the file when the field goes.
- Link a skill that has the field by relative path, such as `[ace-open-pr](../ace-open-pr/SKILL.md)`. The agent cannot load it by name.
- Omit `user-invocable`. `disable-model-invocation` covers Claude Code, Cursor, Antigravity, and OpenCode; `agents/openai.yaml` covers Codex.

### Body

- The goal and what done looks like come first.
- One section holds the constraints: scope and boundaries, each as the action to take.
- Workflows are numbered steps. Quality-critical work has a validate, fix, repeat loop.
- One term per concept. Pick "endpoint", "route", or "path" and use it everywhere.
- Retired steps go under a legacy heading, with no dated "before August 2025" rules.
- The user's verbatim wording stays verbatim.
- One skill per verb. Split review plus deploy plus docs.
- Cut sections for cases the skill does not have.
- Depend on a library's package instead of bundling its source.
- 500 lines is a ceiling, not a target.

### Structure

- `SKILL.md` is the map. Details live in sibling or shared files it links, strictly one level deep (no pass-through index files, and no links from one file under `shared/` to another).
- A linked file over about 100 lines starts with a table of contents.
- Split a file when it is (a) over ~300 words and needed in fewer than half of runs, (b) a mutually exclusive topic or mode, (c) a shared leaf used by two or more skills, or (d) an isolated subagent payload. Inline otherwise; fewer sequential hops cut both latency and token cost.

### Freedom and scripts

- Match freedom to how fragile the step is: judgement work gets the goal and the rules, a fragile sequence (migrate, deploy) gets the exact command.
- A deterministic step (validate, parse, count, call an API) gets a script in `scripts/` that prints its result. Say **Run** or **Read** for each script, every time.
- Scripts take input from flags, env, or stdin, with no interactive prompts. Paths use forward slashes.
- Offer one default tool or path, plus one alternative for the exception.
