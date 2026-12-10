# Diagnose

Find and prove the root cause of an unclear or intermittent bug before fixing it. Done means one command goes red, the repro is minimal, one hypothesis is confirmed by a probe, all temporary files and logs are removed, and the cause and regression-test seam are clear.

## Constraints

- Build the loop first; form root-cause theories only after a loop command goes red.
- Change the repository only for loop files and tagged debug lines. Step 5 removes them.
- Change one variable per probe.
- Find facts yourself. Ask the user only for access, a captured artifact, or a decision.
- Redact every secret in commands, output, and artifacts you show: write `<REDACTED>` in its place. Pass credentials through environment variables.
- Take the test command from the "Checks" section of `ace/VERIFY.md`, how to start the app from "Run the app", and how to try a behavior from "Check behavior". When one is missing, build the loop without it and name the gap in the report.
- Slowness with correct results belongs to [PERF.md](PERF.md), not here.
- On a `"quick fix"` request where the root cause is clear from the symptom and code, skip steps 2 to 4 and report the cause and seam.

## Workflow

1. **Build a loop that goes red.** Spend most of the effort here. Try in order:
   1. A failing test at whatever seam reaches the bug.
   2. An HTTP request script against the running app.
   3. A CLI call with a fixture input, diffed against a known-good output.
   4. A browser run driving the UI with the tool [ace-verify/DEFAULTS.md](../ace-verify/DEFAULTS.md) picks, checking DOM, console, or network.
   5. A replay of a captured request, payload, or event log through the code path.
   6. A throwaway harness running the smallest part of the system that reaches the bug.
   7. A fuzz loop over random inputs, when the bug is "sometimes wrong".
   8. A `git bisect run` script, when the bug appeared between two known states.
   9. A differential run comparing old and new versions on the same input.
   10. A human-in-the-loop script as last resort: read [scripts/hitl-loop.template.sh](scripts/hitl-loop.template.sh), copy it outside the repository, fill in the steps, and ask the user to run it and paste the Captured block back.

   Tighten the loop: make it fast, assert on the exact symptom, pin varying inputs (time, seeds, network, filesystem). For intermittent bugs, raise the failure rate (more runs, parallel, load, tighter timing). Ready once you saw it go red reliably on the exact symptom in seconds. If no loop goes red, stop, report what you tried, and ask for access, an artifact (log, HAR, recording), or temporary logging.

2. **Shrink the repro.** Cut inputs, callers, config, data, and steps one at a time, rerunning after each cut until removing anything else makes the loop pass.

3. **Rank hypotheses.** Write 3 to 5 falsifiable hypotheses, most likely first ("If X is the cause, changing Y makes the bug go away"). Show the list and continue without waiting.

4. **Probe.** Test hypotheses in order, one prediction per probe, using a debugger/REPL or logs tagged with a unique prefix (such as `[DEBUG-a4f2]`). Done when one prediction holds and the rest are ruled out. If all fail, write new hypotheses once; if two rounds confirm nothing, clean up and report what was ruled out and what fact or access is missing. Identify the regression-test seam (public interface that replays the bug at the real call site, or note "no seam" and why).

5. **Clean up.** Remove every tagged debug line and throwaway file, keeping only a failing test at the confirmed seam.

6. **Report.** When called inside `ace-fix`, fold cause and seam into the combined reply. Otherwise print (omitting empty `Ruled out` or `Gaps`):

```
Symptom: what the user saw, as the loop shows it
Loop: `command`, and its red output, redacted
Repro: the smallest input or steps that still fail
Cause: the confirmed hypothesis, its evidence, and (when `communication` is `code`) `path:line`
Ruled out: each other hypothesis and the probe that ruled it out
Regression test: the seam and kept failing test, or "no seam" and why
Gaps: missing `ace/VERIFY.md` sections
```
