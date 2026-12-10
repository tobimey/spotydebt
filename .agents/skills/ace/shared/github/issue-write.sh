#!/usr/bin/env bash
# Writes and updates GitHub Issues for the built-in github-issues tracker.
# Usage:
#   issue-write.sh open [--repo OWNER/NAME] (--title TEXT | --title-file FILE) --body-file FILE --type TYPE [--risk high|low] [--assignee LOGIN] [--ready] [--dry-run]
#   issue-write.sh update NUMBER [--repo OWNER/NAME] (--title TEXT | --title-file FILE) --body-file FILE [--type TYPE] [--risk high|low] [--dry-run]
#   issue-write.sh state NUMBER --from LABEL --to LABEL [--repo OWNER/NAME] [--dry-run]
#   issue-write.sh sub-issue PARENT CHILD [--repo OWNER/NAME] [--dry-run]
#   issue-write.sh block NUMBER BLOCKER [--repo OWNER/NAME] [--dry-run]
# Use --body-file - to read the body from stdin.
# Needs gh (authenticated) and jq.
# Exit 0 on success, 2 on bad input, 1 on command failure.
set -euo pipefail

usage() {
  sed -n '2,/^set -euo/p' "$0" | sed '$d'
}

die_usage() {
  echo "error: $1" >&2
  usage >&2
  exit 2
}

validate_number() {
  case "$1" in
    ''|*[!0-9]*) die_usage "expected numeric issue number, got '$1'" ;;
  esac
}

validate_repo() {
  case "$1" in
    ''|*/*/*) die_usage "invalid repo '$1'" ;;
    */*)
      printf '%s' "$1" | grep -Eq '^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$' || die_usage "invalid repo '$1'"
      ;;
    *) die_usage "invalid repo '$1'" ;;
  esac
}

validate_label() {
  printf '%s' "$1" | grep -Eq '^[A-Za-z0-9:._-]+$' || die_usage "invalid label '$1'"
}

validate_type() {
  case "$1" in
    Bug|Feature|Chore) ;;
    *) die_usage "invalid type '$1' (expected Bug, Feature, or Chore)" ;;
  esac
}

validate_risk() {
  case "$1" in
    high|low|High|Low) ;;
    *) die_usage "invalid risk '$1' (expected high or low)" ;;
  esac
}

validate_assignee() {
  case "$1" in
    @me) ;;
    *) printf '%s' "$1" | grep -Eq '^[A-Za-z0-9-]+$' || die_usage "invalid assignee '$1'" ;;
  esac
}

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

resolve_body_file() {
  local src=$1
  [ -n "$src" ] || die_usage "--body-file is required"
  if [ "$src" = "-" ]; then
    cat > "$tmp/body.md"
    printf '%s' "$tmp/body.md"
  else
    [ -r "$src" ] || die_usage "cannot read body file '$src'"
    printf '%s' "$src"
  fi
}

resolve_title() {
  local text=$1 file=$2 val=""
  if [ -n "$file" ]; then
    [ -r "$file" ] || die_usage "cannot read title file '$file'"
    val=$(tr -d '\r\n' < "$file")
  elif [ -n "$text" ]; then
    val=$text
  else
    die_usage "--title or --title-file is required"
  fi
  [ -n "$(printf '%s' "$val" | tr -d '[:space:]')" ] || die_usage "title cannot be empty"
  printf '%s' "$val"
}

resolve_repo() {
  local repo=$1 dry_run=$2
  if [ -n "$repo" ]; then
    validate_repo "$repo"
    printf '%s' "$repo"
  elif [ "$dry_run" -eq 1 ]; then
    printf '%s' "OWNER/REPO"
  else
    repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
    validate_repo "$repo"
    printf '%s' "$repo"
  fi
}

print_cmd() {
  printf 'DRY-RUN:'
  local arg
  for arg in "$@"; do
    printf ' %q' "$arg"
  done
  printf '\n'
}

[ "$#" -gt 0 ] || die_usage "missing subcommand"
cmd=$1
shift

case "$cmd" in
  -h|--help)
    usage
    exit 0
    ;;
  open)
    repo="" title_text="" title_file="" body_file="" issue_type="" risk="low" assignee="" ready=0 dry_run=0
    while [ "$#" -gt 0 ]; do
      case "$1" in
        --repo) [ "$#" -ge 2 ] || die_usage "missing value for --repo"; repo=$2; shift 2 ;;
        --title) [ "$#" -ge 2 ] || die_usage "missing value for --title"; title_text=$2; shift 2 ;;
        --title-file) [ "$#" -ge 2 ] || die_usage "missing value for --title-file"; title_file=$2; shift 2 ;;
        --body-file) [ "$#" -ge 2 ] || die_usage "missing value for --body-file"; body_file=$2; shift 2 ;;
        --type) [ "$#" -ge 2 ] || die_usage "missing value for --type"; issue_type=$2; shift 2 ;;
        --risk) [ "$#" -ge 2 ] || die_usage "missing value for --risk"; risk=$2; shift 2 ;;
        --assignee) [ "$#" -ge 2 ] || die_usage "missing value for --assignee"; assignee=$2; shift 2 ;;
        --ready) ready=1; shift ;;
        --dry-run) dry_run=1; shift ;;
        -h|--help) usage; exit 0 ;;
        *) die_usage "unknown option '$1'" ;;
      esac
    done
    title=$(resolve_title "$title_text" "$title_file")
    body_path=$(resolve_body_file "$body_file")
    [ -n "$issue_type" ] || die_usage "--type is required"
    validate_type "$issue_type"
    validate_risk "$risk"
    [ -z "$assignee" ] || validate_assignee "$assignee"
    repo=$(resolve_repo "$repo" "$dry_run")

    state_label="ace:needs-human"
    state_name="needs-human"
    if [ "$ready" -eq 1 ]; then
      state_label="ace:ready"
      state_name="ready"
    fi

    labels=(ace-created "$state_label")
    case "$risk" in
      high|High) labels+=(risk:high) ;;
    esac

    create_args=(gh issue create --repo "$repo" --title "$title" --body-file "$body_path")
    for l in "${labels[@]}"; do
      create_args+=(--label "$l")
    done

    if [ "$dry_run" -eq 1 ]; then
      for l in "${labels[@]}"; do
        print_cmd gh label create "$l" --repo "$repo"
      done
      print_cmd "${create_args[@]}"
      print_cmd gh api --method PATCH "/repos/${repo}/issues/NUMBER" -f "type=${issue_type}"
      if [ -n "$assignee" ]; then
        print_cmd gh issue edit NUMBER --repo "$repo" --add-assignee "$assignee"
      fi
      exit 0
    fi

    have=$(gh label list --repo "$repo" --limit 200 --json name --jq '.[].name')
    for l in "${labels[@]}"; do
      if ! printf '%s\n' "$have" | grep -qx "$l"; then
        gh label create "$l" --repo "$repo" >/dev/null
      fi
    done

    url=$("${create_args[@]}" | awk 'NF { line = $0 } END { print line }')
    number=${url##*/}
    validate_number "$number"

    # Confirm every requested label landed.
    got_labels=$(gh issue view "$number" --repo "$repo" --json labels --jq '.labels[].name')
    for l in "${labels[@]}"; do
      if ! printf '%s\n' "$got_labels" | grep -qx "$l"; then
        gh issue edit "$number" --repo "$repo" --add-label "$l" >/dev/null
      fi
    done

    # Issue types exist only in organization-owned repositories.
    type_set=false
    if gh api --method PATCH "/repos/${repo}/issues/${number}" -f "type=${issue_type}" >/dev/null 2>&1; then
      type_set=true
    fi

    if [ -n "$assignee" ]; then
      gh issue edit "$number" --repo "$repo" --add-assignee "$assignee" >/dev/null
    fi

    jq -n --argjson number "$number" --arg url "$url" --arg state "$state_name" --argjson type_set "$type_set" \
      '{number: $number, url: $url, state: $state, type_set: $type_set}'
    ;;
  update)
    [ "$#" -gt 0 ] || die_usage "missing issue number"
    number=$1; shift
    validate_number "$number"
    repo="" title_text="" title_file="" body_file="" issue_type="" risk="" dry_run=0
    while [ "$#" -gt 0 ]; do
      case "$1" in
        --repo) [ "$#" -ge 2 ] || die_usage "missing value for --repo"; repo=$2; shift 2 ;;
        --title) [ "$#" -ge 2 ] || die_usage "missing value for --title"; title_text=$2; shift 2 ;;
        --title-file) [ "$#" -ge 2 ] || die_usage "missing value for --title-file"; title_file=$2; shift 2 ;;
        --body-file) [ "$#" -ge 2 ] || die_usage "missing value for --body-file"; body_file=$2; shift 2 ;;
        --type) [ "$#" -ge 2 ] || die_usage "missing value for --type"; issue_type=$2; shift 2 ;;
        --risk) [ "$#" -ge 2 ] || die_usage "missing value for --risk"; risk=$2; shift 2 ;;
        --dry-run) dry_run=1; shift ;;
        -h|--help) usage; exit 0 ;;
        *) die_usage "unknown option '$1'" ;;
      esac
    done
    title=$(resolve_title "$title_text" "$title_file")
    body_path=$(resolve_body_file "$body_file")
    [ -z "$issue_type" ] || validate_type "$issue_type"
    [ -z "$risk" ] || validate_risk "$risk"
    repo=$(resolve_repo "$repo" "$dry_run")

    edit_args=(gh issue edit "$number" --repo "$repo" --title "$title" --body-file "$body_path")
    case "$risk" in
      high|High) edit_args+=(--add-label risk:high) ;;
      low|Low) edit_args+=(--remove-label risk:high) ;;
    esac

    if [ "$dry_run" -eq 1 ]; then
      print_cmd "${edit_args[@]}"
      if [ -n "$issue_type" ]; then
        print_cmd gh api --method PATCH "/repos/${repo}/issues/${number}" -f "type=${issue_type}"
      fi
      exit 0
    fi

    if [ "$risk" = "high" ] || [ "$risk" = "High" ]; then
      have=$(gh label list --repo "$repo" --limit 200 --json name --jq '.[].name')
      if ! printf '%s\n' "$have" | grep -qx "risk:high"; then
        gh label create risk:high --repo "$repo" >/dev/null
      fi
    fi

    url=$("${edit_args[@]}" | awk 'NF { line = $0 } END { print line }')
    type_set=false
    if [ -n "$issue_type" ]; then
      if gh api --method PATCH "/repos/${repo}/issues/${number}" -f "type=${issue_type}" >/dev/null 2>&1; then
        type_set=true
      fi
    fi
    jq -n --argjson number "$number" --arg url "$url" --argjson type_set "$type_set" \
      '{number: $number, url: $url, type_set: $type_set}'
    ;;
  state)
    [ "$#" -gt 0 ] || die_usage "missing issue number"
    number=$1; shift
    validate_number "$number"
    repo="" from_label="" to_label="" dry_run=0
    while [ "$#" -gt 0 ]; do
      case "$1" in
        --repo) [ "$#" -ge 2 ] || die_usage "missing value for --repo"; repo=$2; shift 2 ;;
        --from) [ "$#" -ge 2 ] || die_usage "missing value for --from"; from_label=$2; shift 2 ;;
        --to) [ "$#" -ge 2 ] || die_usage "missing value for --to"; to_label=$2; shift 2 ;;
        --dry-run) dry_run=1; shift ;;
        -h|--help) usage; exit 0 ;;
        *) die_usage "unknown option '$1'" ;;
      esac
    done
    [ -n "$from_label" ] || die_usage "--from is required"
    [ -n "$to_label" ] || die_usage "--to is required"
    validate_label "$from_label"
    validate_label "$to_label"
    repo=$(resolve_repo "$repo" "$dry_run")

    if [ "$dry_run" -eq 1 ]; then
      print_cmd gh issue edit "$number" --repo "$repo" --remove-label "$from_label" --add-label "$to_label"
      print_cmd gh issue view "$number" --repo "$repo" --json labels --jq '.labels[].name'
      exit 0
    fi
    gh issue edit "$number" --repo "$repo" --remove-label "$from_label" --add-label "$to_label" >/dev/null
    gh issue view "$number" --repo "$repo" --json labels --jq '.labels[].name'
    ;;
  sub-issue)
    [ "$#" -ge 2 ] || die_usage "sub-issue requires PARENT CHILD"
    parent=$1 child=$2; shift 2
    validate_number "$parent"
    validate_number "$child"
    repo="" dry_run=0
    while [ "$#" -gt 0 ]; do
      case "$1" in
        --repo) [ "$#" -ge 2 ] || die_usage "missing value for --repo"; repo=$2; shift 2 ;;
        --dry-run) dry_run=1; shift ;;
        -h|--help) usage; exit 0 ;;
        *) die_usage "unknown option '$1'" ;;
      esac
    done
    repo=$(resolve_repo "$repo" "$dry_run")
    if [ "$dry_run" -eq 1 ]; then
      print_cmd gh api "/repos/${repo}/issues/${child}" --jq .id
      print_cmd gh api --method POST "/repos/${repo}/issues/${parent}/sub_issues" -F sub_issue_id=CHILD_ID
      exit 0
    fi
    child_id=$(gh api "/repos/${repo}/issues/${child}" --jq .id)
    gh api --method POST "/repos/${repo}/issues/${parent}/sub_issues" -F "sub_issue_id=${child_id}" >/dev/null
    ;;
  block)
    [ "$#" -ge 2 ] || die_usage "block requires NUMBER BLOCKER"
    number=$1 blocker=$2; shift 2
    validate_number "$number"
    validate_number "$blocker"
    repo="" dry_run=0
    while [ "$#" -gt 0 ]; do
      case "$1" in
        --repo) [ "$#" -ge 2 ] || die_usage "missing value for --repo"; repo=$2; shift 2 ;;
        --dry-run) dry_run=1; shift ;;
        -h|--help) usage; exit 0 ;;
        *) die_usage "unknown option '$1'" ;;
      esac
    done
    repo=$(resolve_repo "$repo" "$dry_run")
    if [ "$dry_run" -eq 1 ]; then
      print_cmd gh api "/repos/${repo}/issues/${blocker}" --jq .id
      print_cmd gh api --method POST "/repos/${repo}/issues/${number}/dependencies/blocked_by" -F issue_id=BLOCKER_ID
      exit 0
    fi
    blocker_id=$(gh api "/repos/${repo}/issues/${blocker}" --jq .id)
    gh api --method POST "/repos/${repo}/issues/${number}/dependencies/blocked_by" -F "issue_id=${blocker_id}" >/dev/null
    ;;
  *)
    die_usage "unknown subcommand '$cmd'"
    ;;
esac
