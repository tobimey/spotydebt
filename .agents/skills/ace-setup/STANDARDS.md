# Standards module (`standards`)

Configures `ace/CODING_STANDARDS.md` (and optional package standards in a monorepo) in two steps (grouped questions, then save). Read [templates/CODING_STANDARDS.md](templates/CODING_STANDARDS.md) silently first.

When the project keeps its standards in its own docs (a pointer in `ace/CODING_STANDARDS.md`, or docs found as Step 1 of [CORE.md](CORE.md) says), keep them there: read them, ask only for what they lack, and on save write the answers into `ace/CODING_STANDARDS.md` next to its pointer lines, which you create when missing. In Question 3, offer only the starter rules they lack.

## Step 1 of 2 · 📏 Coding standards

Ask these questions together in one step card (numbered per [QUESTIONS.md](../ace/shared/QUESTIONS.md); include Question 4 only in a monorepo with package `ace/` folders). Tell the user they can reply `"save defaults"` to save immediately or answer only what changes.

- **Why:** Sets trust boundaries, ignored paths, accepted risks, and coding rules that reviews and audits enforce alongside your linter.
- **Starter rules:** **Rules:** <1-line summary of the 6 rules> · **Tests:** <1-line summary of the 3 test rules> · **Smells:** <1-line summary of the 5 code smells>, summarized from [templates/CODING_STANDARDS.md](templates/CODING_STANDARDS.md) · **Defaults already skipped:** Generated code, vendored code, lockfiles.
- **Questions:**
  1. **Trust boundaries**: Which parties does this project trust? **A)** None (treat every caller as untrusted) · **B)** Specific parties (name them, such as admins, backend services, or internal network). Recommend **A**.
  2. **Skipped paths & accepted risks**: Add extra skipped paths or accepted risks? **A)** Keep defaults only · **B)** Add paths or accepted risks (list them). Recommend **A**.
  3. **Starter coding rules**: Keep these starter rules? **A)** Keep all of them · **B)** Remove or add specific rules (tell me which). Recommend **A**.
  4. *(Monorepo with package `ace/` folders only)* **Package-specific rules** (`<package list>`): Do any packages need their own rules? **A)** No, root coding standards cover all packages · **B)** Yes (name the package and its rules). Recommend **A**.

## Step 2 of 2 · ✅ Save coding standards

Skip asking if the user confirmed saving in Step 1 (such as `"save defaults"`).

- **Why:** Writes your confirmed coding standards so future reviews and audits follow them.
- **Summary:** **Trust boundaries:** <value or "None"> · **Extra skipped paths / accepted risks:** <value or "Defaults only"> · **Rules:** <"All starter rules" or short list of changes> · **Files:** `ace/CODING_STANDARDS.md` <plus any `PACKAGE/ace/CODING_STANDARDS.md`>
- **Question:** Save coding standards? **A)** Yes, save · **B)** Change something first
- **Recommend:** **A)** You can edit `ace/CODING_STANDARDS.md` anytime.
- **On confirm:** create `ace/CODING_STANDARDS.md` from [templates/CODING_STANDARDS.md](templates/CODING_STANDARDS.md) with the confirmed values (adding `## Accepted risks` when provided, removing rejected rules). For each monorepo package with custom rules, create `PACKAGE/ace/CODING_STANDARDS.md` from [templates/PACKAGE_CODING_STANDARDS.md](templates/PACKAGE_CODING_STANDARDS.md) filling `<PACKAGE>`, `<PACKAGE_PATH>`, and `<PACKAGE_RULES>`. End with a one-line `🎉 Coding standards saved!` (or advance to the next module in `full`).
