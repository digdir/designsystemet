#!/usr/bin/env bash
# Outputs whether the PR has a changeset for the documentation, @web/www, or an
# empty one (`has-changeset`), and whether it changes documentation that must
# have one (`changes-docs`).
# Required env: BASE_REF
set -euo pipefail

# Documentation that users link to or copy, so they need to know when it changes
DOCS_PATHS=(
  apps/www/app/content/patterns
)

# An empty changeset has only two `---` lines, with `{}` between them when it's
# made by `pnpm changeset --empty`. One with a text but no packages doesn't
# count, since the text would never end up in the changelog.
is_empty_changeset() {
  [[ "$(tr -d '[:space:]' < "$1")" =~ ^---(\{\})?---$ ]]
}

# Changesets added or changed in this PR that bump @web/www or are empty
has_changeset=false
while IFS= read -r -d '' file; do
  if grep -q -E "^[\"']?@web/www[\"']?:" "$file" || is_empty_changeset "$file"; then
    has_changeset=true
  fi
done < <(git diff -z --name-only --diff-filter=AM "origin/$BASE_REF"...HEAD -- '.changeset/*.md' ':(exclude).changeset/README.md')
echo "has-changeset=$has_changeset" >> "$GITHUB_OUTPUT"

if git diff --quiet "origin/$BASE_REF"...HEAD -- "${DOCS_PATHS[@]}"; then
  echo "changes-docs=false" >> "$GITHUB_OUTPUT"
else
  echo "changes-docs=true" >> "$GITHUB_OUTPUT"
fi
