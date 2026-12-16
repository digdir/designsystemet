---
name: figma
description: Rules for the Figma plugin and the Figma UI kit, and for changes that show up in Figma. Use when changing anything in figma/ or packages/cli/src/figma, when writing a figma-plugin or figma-ui-kit changeset, or when a CLI or CSS change alters Figma variables or which variables components use.
---

# Working with Figma: the plugin and the UI kit

Building, loading and testing the plugin is described in `figma/plugin/README.md`, and versioning and publishing of the UI kit in `figma/README.md`. This file has what they do not say.

The UI kit itself is a Figma file, not code. In this repo, `figma/ui-kit/` only holds its version, its changelog and the starter theme it uses.

## Before you start on the plugin

- The plugin uses the CLI's built `dist`. `pnpm build:plugin` builds the CLI too, but `pnpm watch:plugin` does not. After a change in `packages/cli`, run `pnpm build:cli` again.

## Code that runs in Figma (`figma/plugin/src/plugin`)

- Use only the async Figma getters, e.g. `getLocalVariablesAsync`. The manifest has `documentAccess: dynamic-page`, so the sync ones throw.
- A long loop must call the pause from `figma/plugin/src/plugin/engine/pause.ts`, so Figma can repaint and does not freeze.
- A new import step needs an `onStep()` call and a higher `PLAN_STEPS` (planning) or `APPLY_STEPS` (applying) in `figma/plugin/src/plugin/import/import-to-figma.ts`. The progress bar is counted from them, in `figma/plugin/src/plugin/session/session.ts`.
- The plugin plans, then applies (`figma/plugin/src/plugin/session/session.ts`). Planning must not write to the file: a planner works on the data read from it and returns ops. The preview is the plan's log, and the tests check it equals the log after applying, so log a change where it's planned.
- Something the user decides is a question (`figma/plugin/src/plugin/engine/questions.ts`): give it an ID that stays the same when the plan is made again, and the safe answer as its default. Don't ask about what the config decides, e.g. the colors.
- Mark everything the import creates with the helpers in `figma/plugin/src/plugin/import/file/ownership.ts`. A later import only deletes what is marked, so the user's own variables and styles are kept. Add fields to the stored data; never rename them.
- Find collections with `FIGMA_COLLECTION` from the CLI, not with the names written out.
- The plugin has no network access (`networkAccess: none`).

## Messages between the UI and the plugin

- Add every new message to the `FigmaMessages` union in `figma/plugin/src/types.ts`.
- Messages to the UI are type checked. Messages from the UI are not: `postToPlugin` takes any payload, so check its fields against the type by hand.

## Testing the plugin

- Unit tests fake the `figma` global with `vi.stubGlobal`; see `figma/plugin/src/plugin/import/variables/variable-sync.test.ts`.
- Then go through "Testing in Figma" in `figma/plugin/README.md`. The tests do not cover what Figma itself does.

## Changesets for Figma

- A change to the plugin needs a `figma-plugin` changeset.
- A CLI or CSS change that alters variables, their values, or which variables the components use, also needs a `figma-ui-kit` changeset in the same pull request. CI reminds you with a comment, and requires it when the pull request has the 🎨 figma label.
- Write it for designers: use Figma's words (variables, modes), and say what they must do in their own copy of the UI kit, if anything.
- If one text works for both developers and designers, add `figma-ui-kit` to the code changeset instead of writing a second one. The change is then listed once in the changelog.
- If you have a connector for Figma, ask for a link to the Figma file, and check that a `figma-ui-kit` changeset matches what is changed there: the components, variables and values it names.
- How to write and publish them is in `figma/README.md`.
