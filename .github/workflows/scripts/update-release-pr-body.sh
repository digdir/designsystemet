#!/usr/bin/env bash
# Replaces the changes per package in the release PR body with the version from changelog.json,
# where each change is listed once. Keeps the intro before "# Releases". Runs after
# changesets/action, which rewrites the body each time and leaves the workspace on the release
# branch, with the new version. Without that version in changelog.json, the body is left as it is.
# Required env: GH_TOKEN, PR_NUMBER
set -euo pipefail

keep_pr() {
  echo "::warning::$1, so the release PR keeps the changelogs per package"
  exit 0
}

version=$(jq -r .version packages/cli/package.json)

# 2 means the version is not there. Any other failure fails the step.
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
