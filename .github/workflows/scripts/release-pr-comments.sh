#!/usr/bin/env bash
# Labels and comments on each pull request in a release.
# Required env: GH_TOKEN, GITHUB_REPOSITORY, TAG
set -euo pipefail

# With the version, so a re-run skips pull requests it already commented on
MARKER="<!-- release-comment:${TAG} -->"
RELEASE_URL="https://github.com/${GITHUB_REPOSITORY}/releases/tag/${TAG}"
LABEL="released"

# Own line, so a failed read fails the job
notes=$(gh release view "$TAG" --repo "$GITHUB_REPOSITORY" --json body --jq .body)

# Only the link group at the end of a line, like ([#5680](…), [`cc33a61`](…))
link="\[(#[0-9]+|\`[0-9a-f]+\`)\]\(https://github\.com/${GITHUB_REPOSITORY}/(pull|issues|commit)/[0-9a-f]+\)"
# Notes saved on github.com end lines with \r\n
prs=$(printf '%s\n' "$notes" \
  | tr -d '\r' \
  | grep -oE "\((${link}(, )?)+\)$" \
  | grep -oE '/pull/[0-9]+' \
  | grep -oE '[0-9]+$' \
  | sort -un || true)

if [ -z "$prs" ]; then
  echo "::warning::No pull requests linked in the notes of ${TAG}. If the notes are missing, add them and re-run this job."
  exit 0
fi

{
  echo "$MARKER"
  echo "🚀 Released in [${TAG}](${RELEASE_URL})."
} > release-comment.md

for pr in $prs; do
  # In a variable, so a failed call fails the job
  existing=$(gh api "repos/${GITHUB_REPOSITORY}/issues/${pr}/comments" --paginate \
    --jq ".[] | select(.body | contains(\"${MARKER}\")) | .id")
  if [ -n "$existing" ]; then
    echo "#${pr} already has the comment for ${TAG}."
    continue
  fi
  # Label first: it's safe to repeat, so a re-run finishes both
  gh api --method POST "repos/${GITHUB_REPOSITORY}/issues/${pr}/labels" \
    -f "labels[]=${LABEL}" > /dev/null
  # GitHub asks for a second between writes
  sleep 1
  gh api --method POST "repos/${GITHUB_REPOSITORY}/issues/${pr}/comments" \
    -F body=@release-comment.md > /dev/null
  echo "Labeled and commented on #${pr}."
  sleep 1
done
