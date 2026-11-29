#!/usr/bin/env bash
# Shows the new version's changes from changelog.json in the release PR, where each change is
# listed once with the packages it affects. changesets/action writes the PR body with one section
# per package; this keeps its introduction and replaces everything from "# Releases" on.
#
# Runs after changesets/action has created or updated the PR. It rewrites the body on every run,
# so this does too. If the version can't be found, the PR is left as changesets/action wrote it.
#
# changesets/action leaves the workspace on the release PR's branch, with the new version in
# package.json and changelog.json, so they are read as they are.
# Required env: GH_TOKEN, PR_NUMBER
set -euo pipefail

keep_pr() {
  echo "::warning::$1, so the release PR keeps the changelogs per package"
  exit 0
}

version=$(jq -r .version packages/cli/package.json)

# Exits with 2 when the version is not there. Anything else, like a changelog.json that can't be
# read, fails this step, so it is seen.
status=0
pnpm node scripts/group-changelogs.ts --release "$version" > release-notes.md || status=$?
[ "$status" -eq 2 ] && keep_pr "No ${version} in changelog.json"
[ "$status" -eq 0 ] || exit "$status"

# A PR body can be at most 65536 characters
if [ "$(wc -c < release-notes.md)" -gt 60000 ]; then
  printf '## designsystemet %s\n\nThe changes are too long to show here. See the changelog of each package under [Files changed](%s/%s/pull/%s/files).\n' \
    "$version" "$GITHUB_SERVER_URL" "$GITHUB_REPOSITORY" "$PR_NUMBER" > release-notes.md
fi

intro=$(gh pr view "$PR_NUMBER" --json body --jq .body | sed '/^# Releases/,$d')
{
  printf '%s\n\n# Releases\n\n' "$intro"
  cat release-notes.md
} > release-pr-body.md
gh pr edit "$PR_NUMBER" --body-file release-pr-body.md
