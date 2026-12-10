#!/usr/bin/env bash
# Prints the state of one GitHub pull request as JSON, with a verdict.
# Usage: pr-state.sh NUMBER [--repo OWNER/NAME] [--wait SECONDS] [--from-json FILE]
#   --wait       poll every 15 seconds while the verdict is WAITING, up to SECONDS (capped at 90).
#   --from-json  read a saved GraphQL response from FILE instead of calling gh.
# Needs gh (authenticated) and jq.
# Exit 0: READY, MERGED, or CLOSED. 1: ACTION. 3: WAITING. 2: bad input.
#
# Verdict:
#   ACTION   conflicts, a failing check, an open review thread whose last
#            comment is not Ace's, or an unhandled inbox item
#   WAITING  checks running, approval missing, a person must answer Ace
#            (thread, requested changes, open question), or merge-blocked
#   READY    nothing left for an agent ("draft": a person marks it ready)
# Inbox: member posts that start with "Ace" (request), requested changes with
# a body, and the newest ace-review report per auditors with findings. An Ace
# post ("<!-- ace-babysit", by a member or bot) handles an item by listing its
# receipt in "<!-- ace-handled: ID@UPDATED_AT ... -->"; an edit brings it back.
# A questions comment stays open until a member writes "Ace ..." after it.
# Outside contributors only show up in outside_posts.
set -euo pipefail

number=""
repo=""
wait_for=0
from_json=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --repo) repo="$2"; shift 2 ;;
    --wait) wait_for="$2"; shift 2 ;;
    --from-json) from_json="$2"; shift 2 ;;
    -h|--help) sed -n '2,/^set -euo/p' "$0" | sed '$d'; exit 0 ;;
    *) number="$1"; shift ;;
  esac
done

case "$number" in
  ''|*[!0-9]*) echo "usage: pr-state.sh NUMBER [--repo OWNER/NAME] [--wait SECONDS] [--from-json FILE]" >&2; exit 2 ;;
esac
[ -n "$repo" ] || [ -n "$from_json" ] || repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
owner=${repo%%/*}
name=${repo#*/}

query='
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      number url state isDraft isCrossRepository
      headRefName baseRefName headRefOid
      mergeable mergeStateStatus reviewDecision
      author { login }
      commits(last: 1) { nodes { commit { committedDate statusCheckRollup { contexts(first: 100) { nodes {
        __typename
        ... on CheckRun { name status conclusion detailsUrl
          isRequired(pullRequestNumber: $number)
          checkSuite { workflowRun { databaseId workflow { name } } } }
        ... on StatusContext { context state targetUrl
          isRequired(pullRequestNumber: $number) }
      } } } } } }
      reviewThreads(first: 100) { nodes {
        id isResolved isOutdated path line
        comments(last: 50) { nodes { databaseId authorAssociation author { __typename login } body createdAt updatedAt url } }
      } }
      reviews(last: 50) { nodes { id authorAssociation author { __typename login } state body createdAt updatedAt url } }
      comments(last: 100) { nodes { id authorAssociation author { __typename login } body createdAt updatedAt url } }
    }
  }
}'

shape='
def text: .body // "";
def is_bot: (.author.__typename == "Bot") or ((.author.login // "") | test("\\[bot\\]$"));
def member: ((.authorAssociation // "") | IN("OWNER", "MEMBER", "COLLABORATOR"))
  or ((.author.login // "") | test("^github-actions(\\[bot\\])?$"));
# GitHub Apps (review bots, Ace itself) show authorAssociation NONE; only repo admins install them, so trust their posts.
def trusted: member or is_bot;
def ace: trusted and (text | contains("<!-- ace-babysit"));
def question: trusted and (text | contains("<!-- ace-babysit-questions -->"));
def report: text | contains("<!-- ace-review -->");
def to_ace: text | test("^\\s*@?ace([\\s,:]|$)"; "i");
def person: member and (is_bot | not) and (ace | not);
def receipt: (.id // "") + "@" + (.updatedAt // "");
def scope: (text | capture("<!-- ace-review:(?<s>[^>]*?) -->") | .s) // "";
# A finding left in the report starts a line with its severity emoji, as ace-review/SKILL.md formats it.
def has_findings: text | test("(^|\n)(🔴|🟡|🔵) \\*\\*");
.data.repository.pullRequest as $pr
| ($pr.commits.nodes[0].commit) as $head
| ([$pr.reviewThreads.nodes[].comments.nodes[]]) as $thread_comments
| ([$pr.comments.nodes[], $thread_comments[] | select(ace) | text
    | scan("<!-- ace-handled:([^>]*)-->")[0] | splits("\\s+") | select(. != "")]) as $handled
| ([$head.statusCheckRollup.contexts.nodes[]? |
    if .__typename == "CheckRun" then
      { name: ((.checkSuite.workflowRun.workflow.name // "") + (if .checkSuite.workflowRun then " / " else "" end) + .name),
        required: .isRequired,
        state: (if .status != "COMPLETED" then "PENDING"
                elif (.conclusion | IN("SUCCESS", "NEUTRAL", "SKIPPED")) then "PASS"
                else "FAIL" end),
        conclusion, run_id: .checkSuite.workflowRun.databaseId, link: .detailsUrl }
    else
      { name: .context, required: .isRequired,
        state: (if (.state | IN("PENDING", "EXPECTED")) then "PENDING"
                elif .state == "SUCCESS" then "PASS" else "FAIL" end),
        conclusion: .state, run_id: null, link: .targetUrl }
    end]) as $checks
| ([$pr.reviewThreads.nodes[] | select(.isResolved | not)]) as $open_threads
| ([$open_threads[] | select(((.comments.nodes | last) // {}) | (ace | not) and trusted) |
    { thread_id: .id, path, line, outdated: .isOutdated,
      comments: [.comments.nodes[] | select(trusted) | { id: .databaseId, author: .author.login, bot: is_bot, body, created_at: .createdAt, url }] }]) as $threads
| ([$open_threads[] | select((.comments.nodes | last) // {} | ace)] | length) as $answered_threads
| ([ ($pr.comments.nodes[] | select(person and to_ace) | . + { kind: "request" }),
     ($pr.reviews.nodes[] | select(trusted and (ace | not))
       | if .state == "CHANGES_REQUESTED" and text != "" then . + { kind: "changes-requested" }
         elif person and to_ace then . + { kind: "request" }
         else empty end),
     ([$pr.comments.nodes[] | select(trusted and report)] | group_by(scope)
       | map(sort_by(.updatedAt) | last | select(has_findings)) | .[] | . + { kind: "review-findings" }) ]
   | map(select((receipt | IN($handled[])) | not)
         | { kind, receipt: receipt, author: (.author.login // "ghost"), body, updated_at: .updatedAt, url })) as $inbox
| ([$pr.comments.nodes[] | select(question)] | sort_by(.createdAt) | last) as $question
| ($question != null and all($pr.comments.nodes[], $pr.reviews.nodes[], $thread_comments[]
    | select(person and to_ace) | .createdAt; . <= $question.updatedAt)) as $question_open
| (([$open_threads[] | select(((.comments.nodes | last) // {}) | trusted | not)] | length)
   + ([$pr.comments.nodes[], $pr.reviews.nodes[]
       | select((trusted | not) and (to_ace or report or .state == "CHANGES_REQUESTED"))] | length)) as $outside
| ([$checks[] | select(.state == "FAIL")]) as $failing
| ([$checks[] | select(.state == "PENDING")]) as $pending
| ($pr.mergeable == "CONFLICTING" or $pr.mergeStateStatus == "DIRTY") as $conflicts
| ([ (if $conflicts then "conflicts" else empty end),
     (if ($failing | length) > 0 then "failing-checks" else empty end),
     (if ($threads | length) > 0 then "review-threads" else empty end),
     ($inbox | map(.kind) | unique[]) ]) as $action
| (([ (if ($pending | length) > 0 then "checks-running" else empty end),
      (if $pr.reviewDecision == "REVIEW_REQUIRED" then "needs-approval" else empty end),
      (if $answered_threads > 0 then "threads-answered" else empty end),
      (if $question_open then "questions-open" else empty end),
      (if $pr.reviewDecision == "CHANGES_REQUESTED" then "changes-requested-awaiting-reviewer" else empty end),
      (if $pr.mergeable == "UNKNOWN" then "mergeability-unknown" else empty end) ])
   | if length == 0 and $pr.mergeStateStatus == "BLOCKED" then ["merge-blocked"] else . end) as $wait
| { verdict: (if $pr.state != "OPEN" then $pr.state
               elif ($action | length) > 0 then "ACTION"
               elif ($wait | length) > 0 then "WAITING"
               else "READY" end),
    reasons: (if ($action | length) > 0 then $action
              elif ($wait | length) > 0 then $wait
              elif $pr.isDraft then ["draft"]
              else [] end),
    number: $pr.number, url: $pr.url, state: $pr.state, draft: $pr.isDraft,
    from_fork: $pr.isCrossRepository,
    head: $pr.headRefName, base: $pr.baseRefName, head_sha: $pr.headRefOid,
    merge_state: $pr.mergeStateStatus, mergeable: $pr.mergeable,
    review_decision: $pr.reviewDecision,
    failing_checks: $failing, pending_checks: ($pending | map(.name)),
    passing_checks: ([$checks[] | select(.state == "PASS")] | length),
    unresolved_threads: $threads, answered_threads: $answered_threads,
    inbox: $inbox,
    open_question: (if $question_open then $question.url else null end),
    outside_posts: $outside }'

snapshot() {
  if [ -n "$from_json" ]; then
    jq "$shape" "$from_json"
  else
    gh api graphql -f query="$query" -F owner="$owner" -F name="$name" -F number="$number" \
      | jq "$shape"
  fi
}

if [ "$wait_for" -gt 90 ]; then
  wait_for=90
fi

deadline=$(( $(date +%s) + wait_for ))
while :; do
  out=$(snapshot)
  verdict=$(printf '%s' "$out" | jq -r .verdict)
  if [ "$verdict" != "WAITING" ] || [ "$(date +%s)" -ge "$deadline" ]; then
    break
  fi
  sleep 15
done

printf '%s\n' "$out"
case "$verdict" in
  READY|MERGED|CLOSED) exit 0 ;;
  ACTION) exit 1 ;;
  *) exit 3 ;;
esac
