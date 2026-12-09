---
name: designsystemet
description: Repo-wide conventions for designsystemet.no — the project name in prose, pull request titles, changesets and lockfile cleanup. Use for any change to packages, the Figma plugin, docs or pull requests here.
---

# Working in designsystemet.no

## Writing

- The project is called designsystemet.no in prose, not Designsystemet.

## Pull requests

- Titles follow Conventional Commits: at most 100 characters, lowercase start of the subject, no trailing period.
- Every user-facing change to a published package needs a changeset. Breaking changes are `major` and say what the user must do.
- A chore or internal change in `packages/cli`, `packages/css`, `packages/react` or `packages/web` that doesn't affect users needs an empty changeset to pass the check: a file in `.changeset/` with only two `---` lines.
- Before a pull request is marked ready for review or the team is asked to review it, have an agent review the changes (for example with `/code-review`), and fix or answer what it finds. Until then, keep the pull request as a draft.
- CONTRIBUTING.md asks AI agents to add a `pr_implementation.md` file. That is for contributors outside the team, who work from a fork. Don't add it when the branch is pushed to `digdir/designsystemet` itself.

## Changesets

- Start with the component in bold and the colon outside it: `**Button**:`. For several: `**Checkbox, Radio**:`.
- Start the text with an uppercase letter, and end each sentence in the summary with a period: `**Button**: Fixed focus ring in Safari.` Code in backticks keeps its own case: ``**Dialog**: `closedby` now defaults to `any`.``
- Write the summary on one line. The changelog generator adds the pull request link to its end, so don't add it yourself, and a sentence that continues on the next line ends up after the link. Details such as a table or a longer explanation go below, after a blank line.
- Write code such as `<Button>` in backticks. The text is markdown on designsystemet.no and in the GitHub release, and a bare tag is read as HTML and left out of the page, which fails `pnpm node scripts/group-changelogs.ts --check` in the pull request.
- Never list an ignored package (`@web/themebuilder`, `@web/storybook`, `@internal/*`); it breaks the release.
- When the same text fits several packages, list them all in one changeset, so it's shown once in the changelog. Changesets in other words show up as separate changes.
- To credit a contributor, or someone whose feedback led to the change, add `(thanks @username)` at the end of the summary line, after its period, with `thanks` in lowercase: `**Button**: Fixed focus ring in Safari. (thanks @username)`. Check that the username exists, so we don't credit or notify a stranger.

## Dependencies

- If `pnpm install` adds unused `@digdir/*@file:packages/...` entries to the lockfile, remove them; they break the CI build.
