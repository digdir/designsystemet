# Changesets

A changeset describes a change for the people who use designsystemet.no. Its text is what they read in the changelog: in each package's `CHANGELOG.md`, on the [changelog page](https://designsystemet.no/en/changelog) and in the GitHub release. These are the rules for writing one. [Changesets](https://github.com/changesets/changesets) itself has its own documentation.

## When a pull request needs one

- Every change users notice in a published package: `packages/cli`, `packages/css`, `packages/react`, `packages/types` or `packages/web`. Breaking changes are `major` and say what the user must do.
- A chore or internal change in `packages/cli`, `packages/css`, `packages/react` or `packages/web` that doesn't affect users needs an empty changeset to pass the check: a file in `.changeset/` with only two `---` lines. Changes only to READMEs, `.mdx` files, stories (`*.stories.tsx`, `*.chromatic.tsx`) or tests (`*.test.ts`, `*.test.tsx`) don't need one.
- A change to the Figma plugin or the Figma UI kit, see [Figma plugin and UI kit](#figma-plugin-and-ui-kit).
- A change to a pattern or best practice on designsystemet.no, see [Patterns and best practices](#patterns-and-best-practices).

## Adding one

Run `pnpm changeset` in the root of the repository and select the packages. The prompt only takes a single line, so for more than that, leave the summary empty and write it in the file it creates in `.changeset/`:

```md
---
"@digdir/designsystemet-react": patch
"@digdir/designsystemet-css": patch
---

**Button**: Fixed focus ring in Safari.
```

## Writing one

- Start with the component in bold and the colon outside it: `**Button**:`. For several: `**Checkbox, Radio**:`.
- Start the text with an uppercase letter, and end each sentence in the summary with a period: `**Button**: Fixed focus ring in Safari.` Code in backticks keeps its own case: ``**Dialog**: `closedby` now defaults to `any`.``
- Write the summary on one line. The changelog generator adds the pull request link to its end, so don't add it yourself, and a sentence that continues on the next line ends up after the link. Details such as a table or a longer explanation go below, after a blank line.
- Write code such as `<Button>` in backticks. The text is markdown on designsystemet.no and in the GitHub release, and a bare tag is read as HTML and left out of the page, which fails `pnpm node scripts/group-changelogs.ts --check` in the pull request.
- Never list an ignored package (`@web/themebuilder`, `@web/storybook`, `@internal/*`); it breaks the release.
- When the same text fits several packages, list them all in one changeset, so it's shown once in the changelog. Changesets in other words show up as separate changes.
- To credit a contributor, or someone whose feedback led to the change, add `(thanks @username)` at the end of the summary line, after its period, with `thanks` in lowercase: `**Button**: Fixed focus ring in Safari. (thanks @username)`. Check that the username exists, so we don't credit or notify a stranger.

## Figma plugin and UI kit

- A change to the plugin needs a `figma-plugin` changeset.
- A CLI or CSS change that alters variables, their values, or which variables the components use, also needs a `figma-ui-kit` changeset in the same pull request. CI reminds you with a comment, and requires it when the pull request has the 🎨 figma label.
- Write it for designers: use Figma's words (variables, modes), and say what they must do in their own copy of the UI kit, if anything.
- If one text works for both developers and designers, add `figma-ui-kit` to the code changeset instead of writing a second one. The change is then listed once in the changelog.
- Publishing the plugin and the UI kit is described in [figma/README.md](../figma/README.md).

## Patterns and best practices

- A change under `apps/www/app/content/patterns` or `apps/www/app/content/best-practices` needs a changeset for `@web/www`; CI fails without one. Users link to and copy these pages, so write what changed for them.
- Start with the page's English title in bold, after `Pattern:` for a pattern or `Best practice:` for a best practice, with the period inside the bold: `**Pattern: Date and time.** Clarified when to show the time zone.` The text after it follows [Writing one](#writing-one), except the component prefix.
- For a change users don't need to know about, like a typo, the `skip-docs-changeset` label on the pull request passes the check instead.
