# Ticket tracker

Tickets live in GitHub Issues, as `ticket_tracker` in `ace/config.json` says. Ace follows its built-in GitHub Issues tracker. The sections below add to it or replace its section with the same job.

## Project and fields

Project: `<PROJECT_OWNER>` project `<PROJECT_NUMBER>`, with single-select fields `<PRIORITY_FIELD>` and `<SIZE_FIELD>`. This works for projects owned by a user or an org.

Add the ticket to the project, then set Priority and Size when the caller supplied them (one field per call):

```bash
gh project item-add <PROJECT_NUMBER> --owner <PROJECT_OWNER> --url TICKET_URL
gh project item-edit <PROJECT_NUMBER> --owner <PROJECT_OWNER> --url TICKET_URL --field "<PRIORITY_FIELD>" --value High
gh project item-edit <PROJECT_NUMBER> --owner <PROJECT_OWNER> --url TICKET_URL --field "<SIZE_FIELD>" --value M
```

Replace both values with the option names. If a command fails, keep the ticket and name the failure in the reply (an old `gh` without `--field` needs `gh upgrade`).
