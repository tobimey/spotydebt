# Custom auditors (`ace/auditors/`)

Optional. One file per custom auditor at the repo root, such as `ace/auditors/ACCESSIBILITY.md`, for an area checked with its own severity. Single rules belong in `ace/CODING_STANDARDS.md`. `ace-review` runs each file as its own auditor, `ace-audit` as its own domain, and `ace-garden` as a topic when asked. The auditor's name is the file name in lower case without `.md`; pick a name no built-in auditor, audit domain, or garden topic uses (such as `security`, `code`, or `naming`).

| Section | What it holds | Default |
|---|---|---|
| Find | What counts as a finding | Required |
| Drop | What to leave out even when found | Required |
| Severity | What makes a finding Critical, High, Medium, or Low | Required |
| Before scanning | What to read first | Nothing |
| Belongs elsewhere | What another auditor owns | Coding standards go to Standards; logic, security, performance, and architecture go to Code. |
| Bar | Which findings an audit files | Only Critical and High, highest first. Ties go to the smaller safe fix. |
| Ticket | How an audit ticket looks | Title starts with `<Name>: `. Type is `Chore`. Who this is from is `<Name> Auditor`. |

**Default.** No folder, no custom auditors. Copy `ace-setup/templates/AUDITOR.md` to add one.
