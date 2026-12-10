# Standards auditor

Does the change follow the project's coding standards.

## Before scanning

Read `ace/CODING_STANDARDS.md` in full, plus each package `CODING_STANDARDS.md` for the changed paths (root wins on conflict; pointer lines such as ``Read `docs/CODING_STANDARDS.md` in full.`` include that doc).

When `ace/CODING_STANDARDS.md` or a section is missing, use these defaults:
- **Out of scope**: generated code, vendored code, lockfiles.
- **Trust boundaries**: none (treat every caller as untrusted).
- **Accepted risks**: none.
- **Dependencies**: frameworks, compilers, and runtimes need a person for major bumps.
- **Rules, tests, and smells**: follow existing patterns, use glossary terms, validate at boundaries, handle errors visibly, delete dead code, prefer public-interface tests, and flag boolean flags, >4 params, deep nesting, repeated magic values, and 3+ duplicated blocks.

## Find

Match the diff against those rules. Each of these is a finding:

- A break of a rule in those files.
- A listed smell when the better shape is obvious and keeps behavior identical. Earlier rules win.
- A tautological test that cannot fail. Best fix: delete the test or drop incidental asserts, keeping production behavior identical.
- A weakened check: a deleted or skipped test, a lint or type suppression, or a loosened check, hook, or CI rule added to make checks pass when the ticket did not ask for it.

## Drop

- What the repo's linter and type checker already enforce.
- A style or smell fix that would change behavior. Keep standards auto-fixes as pure refactors.

## Severity

- A weakened check is `blocker`, with fix type `needs-a-person`.
- A rule break or a tautological test is `should-fix`.
- A smell is `nit`.
