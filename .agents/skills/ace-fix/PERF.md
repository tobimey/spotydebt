# Performance fix

Fix something that works right but is too slow (a page, query, build, or job).

1. **Measure baseline.** Measure it the way the user hits it, three runs or more. Record the command, each number, and the spread. When it is not slow, report the numbers and stop.
2. **Profile.** Find where the time goes with a profiler or timers around each step, and trace it to its source. (If the user only reported slowness without asking to fix it, propose the fix and stop here.)
3. **Implement.** Run [ace-implement](../ace-implement/SKILL.md) with the fix for that source as the plan. Behavior stays the same.
4. **Re-measure.** Measure again the exact same way. When the gain is inside the spread, revert the fix and stop. Report the numbers before and after with the command.
