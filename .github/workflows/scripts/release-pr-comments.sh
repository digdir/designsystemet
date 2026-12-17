#!/usr/bin/env bash
# Comments on each pull request in a release that it was released, with a link to the
# GitHub release.
# The pull requests are read from the links in the release notes.
# Required env: GH_TOKEN, GITHUB_REPOSITORY, TAG
set -euo pipefail

# The version in the marker, so a re-run skips the pull requests it already commented on
MARKER="<!-- release-comment:${TAG} -->"
RELEASE_URL="https://github.com/${GITHUB_REPOSITORY}/releases/tag/${TAG}"

prs=$(gh release view "$TAG" --repo "$GITHUB_REPOSITORY" --json body --jq .body \
  | grep -oE "https://github\.com/${GITHUB_REPOSITORY}/pull/[0-9]+" \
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
  # --paginate runs the filter on each page, so look for any page that has the marker
  if gh api "repos/${GITHUB_REPOSITORY}/issues/${pr}/comments" --paginate \
    --jq "any(.[]; .body | contains(\"${MARKER}\"))" | grep -q true; then
    echo "#${pr} already has the comment for ${TAG}."
    continue
  fi
  gh pr comment "$pr" --repo "$GITHUB_REPOSITORY" --body-file release-comment.md
done
