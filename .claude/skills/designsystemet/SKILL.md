---
name: designsystemet
description: Repo-wide conventions for designsystemet.no — the project name in prose, pull request titles, changesets and lockfile cleanup. Use for any change to packages, the Figma plugin, docs or pull requests here.
---

# Working in designsystemet.no

## Writing

- The project is called designsystemet.no in prose, not Designsystemet. This does not apply to `author:` in the frontmatter of blog posts, which picks the avatars.

## Pull requests

- Titles follow Conventional Commits: at most 100 characters, lowercase start of the subject, no trailing period.
- Before a pull request is marked ready for review or the team is asked to review it, have an agent review the changes (for example with `/code-review`), and fix or answer what it finds. Until then, keep the pull request as a draft.
- CONTRIBUTING.md asks AI agents to add a `pr_implementation.md` file. That is for contributors outside the team, who work from a fork. Don't add it when the branch is pushed to `digdir/designsystemet` itself.

## Changesets

- Every user-facing change to a published package needs a changeset, and a chore in a package may need an empty one. Before you write or review a changeset, read `.changeset/README.md`. It has when a pull request needs one and how to write it, also for Figma and for patterns and best practices.

## Dependencies

- If `pnpm install` adds unused `@digdir/*@file:packages/...` entries to the lockfile, remove them; they break the CI build.
