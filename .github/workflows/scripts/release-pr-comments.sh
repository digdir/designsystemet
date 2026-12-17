#!/usr/bin/env bash
# Labels each pull request in a release as released, and comments on it with a link to
# the GitHub release.
# The `released` label must exist in the repository.
# The pull requests are read from the links in the release notes.
# Required env: GH_TOKEN, GITHUB_REPOSITORY, TAG
set -euo pipefail

# The version in the marker, so a re-run skips the pull requests it already commented on
MARKER="<!-- release-comment:${TAG} -->"
RELEASE_URL="https://github.com/${GITHUB_REPOSITORY}/releases/tag/${TAG}"
LABEL="released"

# On its own, so a release that can't be read fails the job
notes=$(gh release view "$TAG" --repo "$GITHUB_REPOSITORY" --json body --jq .body)

# Only the links the changelog adds after each change, like ([#5703](…)) or
# ([#5680](…), [#5713](…)), and not links to other pull requests in a change's text
pr_link="\[#[0-9]+\]\(https://github\.com/${GITHUB_REPOSITORY}/(pull|issues)/[0-9]+\)"
prs=$(printf '%s\n' "$notes" \
  | grep -oE "\((${pr_link}(, )?)+\)" \
  | grep -oE '/pull/[0-9]+' \
  | grep -oE '[0-9]+$' \
  | sort -un || true)

if [ -z "$prs" ]; then
  echo "No pull requests linked in the notes of $TAG."
  exit 0
fi

{
  echo "$MARKER"
  echo "🚀 Released in [${TAG}](${RELEASE_URL})."
} > release-comment.md

for pr in $prs; do
  # In a variable, so a failing call stops the job instead of reading as "no comment"
  existing=$(gh api "repos/${GITHUB_REPOSITORY}/issues/${pr}/comments" --paginate \
    --jq ".[] | select(.body | contains(\"${MARKER}\")) | .id")
  if [ -n "$existing" ]; then
    echo "#${pr} already has the comment for ${TAG}."
    continue
  fi
  # Labeling again is harmless, so the label goes on first: a re-run then finishes both.
  gh api --method POST "repos/${GITHUB_REPOSITORY}/issues/${pr}/labels" \
    -f "labels[]=${LABEL}" > /dev/null
  # GitHub asks for at least a second between writes, or a big release hits its
  # per-minute limit on writes
  sleep 1
  gh api --method POST "repos/${GITHUB_REPOSITORY}/issues/${pr}/comments" \
    -F body=@release-comment.md > /dev/null
  echo "Labeled and commented on #${pr}."
  sleep 1
done
