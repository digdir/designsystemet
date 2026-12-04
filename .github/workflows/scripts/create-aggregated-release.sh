#!/usr/bin/env bash
# Creates the GitHub release (vX.Y.Z) with the version from changelog.json as its notes.
# Required env: GH_TOKEN, TAG
set -euo pipefail

# The packages are already published, so the release is made even without notes: a failing step
# would skip the deploys, and the release date is read from the release.
if ! pnpm node scripts/group-changelogs.ts --release "${TAG#v}" > release-notes.md; then
  echo "::warning::Could not read ${TAG#v} from changelog.json, so the release has no notes. Edit them in afterwards."
  printf '_No changelog entry found. See the changelog of each package._\n' > release-notes.md
fi
gh release create "$TAG" \
  --title "$TAG" \
  --notes-file release-notes.md \
  --target "$GITHUB_SHA"
