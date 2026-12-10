# Verify

How to prove a change works in this project. Every ace skill that runs checks or verifies behavior follows this file.

## Checks

Run every command below: install (so a fresh clone works), lint, typecheck, tests, build, and any other check CI runs. A change is done only when each one passes.

```bash
pnpm install --frozen-lockfile
pnpm check      # Ultracite: oxlint + oxfmt
pnpm typecheck  # next typegen && tsc --noEmit
pnpm build
# No test runner or CI workflow yet.
```

## Run the app

`pnpm dev` serves the app at http://127.0.0.1:3000 (ready when the page responds).

Spotify sign-in needs `.env.local` with:

- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL` (`http://127.0.0.1:3000` in dev; Spotify rejects `localhost`)

Without them, only signed-out pages and `/api/auth/*` can be checked.

## Check behavior

How to try a change, by what it touches. Use every line that matches the change. Each line names the tool, the command that shows it is ready, where to start, and what to look at. `ace-verify` proposes a line when it finds a kind of change this list misses, and a fix for a line that is wrong.

- **UI / pages**: `agent-browser` (install: `npm i -g agent-browser`; ready: `agent-browser doctor --offline --quick`). `open http://localhost:3000`, `snapshot -i`, act on refs; check the changed page renders, its controls work, and it looks right in light and dark theme.
- **API / auth routes**: `curl` (ready: `curl --version`). Request `http://localhost:3000/api/...`; check status code and response body. The Spotify OAuth login itself needs a real account: ask the user to complete that step.
