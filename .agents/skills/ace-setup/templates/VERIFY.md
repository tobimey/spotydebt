# Verify

How to prove a change works in this project. Every ace skill that runs checks or verifies behavior follows this file.

## Checks

Run every command below: install (so a fresh clone works), lint, typecheck, tests, build, and any other check CI runs. A change is done only when each one passes.

```bash
<CHECK_COMMANDS>
```

## Run the app

<RUN_APP>

## Check behavior

How to try a change, by what it touches. Use every line that matches the change. Each line names the tool, the command that shows it is ready, where to start, and what to look at. `ace-verify` proposes a line when it finds a kind of change this list misses, and a fix for a line that is wrong.

<CHECK_BEHAVIOR>
