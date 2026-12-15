#!/usr/bin/env bash
# Versions and publishes a changeset snapshot release, and outputs the
# published package names.
# Required env: TAG
set -euo pipefail

pnpm changeset version --snapshot
echo '---'
echo 'Detected Changes:'
git diff
echo '---'
pnpm run publish-packages --tag "$TAG" --no-git-tag | tee publish.log
{
  echo 'packages<<EOF'
  (grep -oE '@digdir/[^ ]+@[0-9][^ ]*' publish.log | sort -u || true)
  echo 'EOF'
} >> "$GITHUB_OUTPUT"
