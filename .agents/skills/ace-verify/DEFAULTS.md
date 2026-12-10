# `ace/VERIFY.md` defaults

Used when `ace/VERIFY.md` (or a section in it) is missing, or when picking a behavior-check tool.

| Section | What it holds | Default |
|---|---|---|
| Checks | Commands that must pass: install, lint, typecheck, tests, build | The install and check commands the CI workflow runs, plus any lint, typecheck, test, or build script in `package.json`, `Makefile`, or build config that CI skips. In a workspace, run only touched packages with CI's filter. When none exist, report no checks. |
| Run the app | How to start the app, or `None.` | The dev or start script, port, and setup from the README. `None.` for a library or CLI. |
| Check behavior | How to try each kind of change: tool, ready command, entry point, what to check | None. Pick a tool below. |

## Pick the tool

Use the fastest tool made for agents so each try takes few steps and tokens. Take the first that fits:

1. A control CLI or script the repo has for driving its app.
2. The tool for the surface in the table. Pin it in the repo when the user agrees (such as `npm install agent-browser`), else name its install command so every agent and runner can get it.
3. A tool built into this agent environment (such as a browser MCP or preview pane) only when 1 and 2 cannot run here; propose the tool from 2 for the verify file.

Prefer a tool above over one-off Playwright/Puppeteer scripts or screenshot coordinate clicks. For a surface the table lacks, pick the newest tool made for agents to drive it and say why.

| Surface | Tool | Ready |
|---|---|---|
| Web page, Electron app, Safari in iOS Simulator | [`agent-browser`](https://github.com/vercel-labs/agent-browser): `open` a URL, `snapshot -i` for refs, act on a ref (`click @e1`). Attach to running Electron/Chrome with `--cdp`. `--help` lists the rest. | `agent-browser doctor --offline --quick` |
| API endpoint | `curl`: send the request, check status and body | `curl --version` |
| CLI or TUI | The CLI itself; for interactive TUIs, `tmux` (`send-keys`, `capture-pane -p`) | `tmux -V` |
