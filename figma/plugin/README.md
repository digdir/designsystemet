# Designsystemet Figma plugin

Imports a Designsystemet config, e.g. from [the theme builder](https://theme.designsystemet.no), into a Figma file as variable collections, variables, text styles and effect styles, and updates the components in a copy of the UI kit when a release changes them.

## How the plugin updates a file

**Import** and **Migrate**, the two cards on the start view, open a wizard ([wizard.tsx](./src/ui/wizard/wizard.tsx), with its state in [use-wizard.ts](./src/ui/wizard/use-wizard.ts)) that does it step by step. Each step the user takes shows where it is, e.g. "Step 2 of 3". Updating the file and Done aren't counted, and the progress while the plugin works has no step numbers. The steps depend on what's needed ([steps.ts](./src/ui/wizard/steps.ts)):

1. **Choose a migration** (Migrate only): every migration as a card, oldest first, with whether and when it was applied to this file. Choosing one goes on with it. When only one is due, it's chosen and the step is skipped; going back from the next step shows the list. If the file lacks variables the migration requires, e.g. ones a newer config adds, the import step comes next, and both are applied together.
2. **Add your config:** upload the config, or paste it. A line under the upload names the file and its themes.
3. **Preview:** everything that will change, with **Apply changes**. Nothing has changed yet.
4. **Updating the file:** saves a version of the file, then makes the changes.
5. **Done:** a card with what changed, which opens the full list.

The plugin plans first and applies later ([session.ts](./src/plugin/session/session.ts)). A plan reads the file into plain data, and works out the changes without writing anything, so the preview is the plan's log. Applying writes what was planned. If the file has changed since, nothing is applied, and the flow plans again and shows the new preview. A plan can have questions ([engine/questions.ts](./src/plugin/engine/questions.ts)), e.g. whether to remove a mode the user made, each with the safe answer as its default. The wizard doesn't show them, as testers found a step of questions overwhelming, so the defaults are what's applied. Showing them again is a change to the UI only: the answers are sent with the plan, and kept by the question's ID when the plan is made again.

If an Apply doesn't finish, e.g. because Figma was closed while it stopped responding, the wizard's first step says so the next time, with the version to restore ([unfinished.ts](./src/plugin/session/unfinished.ts)). The marker is kept in the plugin's storage on the device, keyed by an ID in the file's plugin data, as Undo would bring back a marker cleared in the file. An Apply that stops with an error clears it, as the error is shown then.

## What an import does

An import makes the file match the config:

- Saves a version of the file to its version history before applying, named "Before import", or "Before import and migration" with a migration, so the user can restore the file as it was. The description has the plugin's version, the themes and the migrations, a line each (see [save-version.ts](./src/plugin/session/save-version.ts)).
- Creates the collections, modes, variables, text styles and effect styles in the config, and updates the ones that already exist, matched by name.
- Only writes what has changed, so importing the same config again changes nothing.
- Deletes modes, variables and styles from earlier imports that are no longer in the config. What the import creates is marked with plugin data, so items added by hand are kept unless an import adopts them by updating an item with a matching name; items renamed or duplicated after an import are also kept (see [ownership.ts](./src/plugin/import/file/ownership.ts)).
- Keeps modes, variables and styles the user made that aren't in the config, and lists them in the log. Removing them is a question the wizard doesn't show; see above.
- Leaves other collections and styles alone.
- Reads configs from before a theme's colors became one list, with `main` and `support`, as if they were updated (see [create-token-model.ts](./src/plugin/import/tokens/create-token-model.ts)).

The Color collection has a mode per color, and its colors are always the config's: the UI kit's colors are examples. So every mode there counts as the import's, also the UI kit's and ones made by hand. The config's first color is the first mode, as layers without a Color mode get the first one, as in the CSS. Otherwise a file could end up with neutral as its default color. The other colors keep their place, and new ones are added at the end. Figma can't move a mode, so:

- When the first color goes, it's renamed to the config's first, so it stays first and layers set to it keep a color. The log lists this as the old color deleted and the new one created, as it does with any rename the user didn't choose, e.g. Figma's "Mode 1" in a new collection.
- When the config's first color is further back, the colors before it are removed and added again at the end, or all of them when it's new. Layers set to them are set to the new modes, which loads every page. The preview leaves this out, as only Figma needs it. The log after Apply lists it as moved. Usually nothing moves.

The preview and the log show what the import changes, and what it kept. In the development build (`pnpm watch`), the log also has how long each step took.

The plugin explains this and Migrate to users in [the about view](./src/ui/about/about.tsx), opened with **How it works** on the start view. Keep the two in sync.

### Limitations

- Each theme, color scheme and size is a mode, and Figma limits how many modes a collection can have depending on the plan.
- Text and effect styles can't have modes, so they get the values of the first theme, in the light color scheme.
- The fonts in the config must be available in Figma. The import stops before writing anything if one isn't.
- A file with the colors from before version 1.17 of the UI kit, in Main color and Support color, must be updated first. The import would add a Color collection that no component uses, so it stops before writing anything, and links to the [migration guide](https://designsystemet.no/no/blog/migrate-simpler-color) (see [old-colors.ts](./src/plugin/import/file/old-colors.ts)). The guide uses the [Designsystemet migration helper](https://www.figma.com/community/plugin/1641069372132680632/designsystemet-migration-helper), and the import replaces its export from Token Studio: **Rename variables** in the helper, the import, and then **Run migration** in the helper. **Migrate** must wait until after that, as the helper sets the neutral mode again. A file with both the old and the new colors gets a warning in the preview: the old ones get new values, but not colors that are new in the config.

## Migrations

When a release changes which variables the UI kit's components use, users with their own copy of the UI kit need their layers updated too. An import can't do this, as it only updates variables and styles. A migration does: on the **Choose a migration** step, the user chooses one, and the card says whether and when it was applied to the file. One already applied can run again, and finds nothing to change. The preview has a summary of what will change in each component. Before applying, the plugin saves a version of the file to its version history, named "Before migration", with the migration in its description. Undo in Figma takes back all of it at once. With an import in the same flow, the migration is planned against the variables as the import will leave them, and applied after it. The file records which migrations were applied, and when.

A migration finds the UI kit's components by page and name (see [Finding the UI kit's pages](#finding-the-ui-kits-pages)), and rebinds the color variables on their layers by rules (see [rebind.ts](./src/plugin/migrate/rebind.ts)). It changes main components first. Layers in instances of those components follow them, so only their overrides are changed there, and layers whose rule in the instance's component differs, e.g. text from Typography in Error summary, which is danger. The rules see the variable such a layer had before the migration. Layers in instances of other components, e.g. text from Typography in Dialog, are changed in place, which overrides them in that component.

What a migration leaves alone, which the plugin and the changeset tell users:

- Components and layers the user made outside the UI kit's components, even if they use the same variables.
- Colors the user overrode on instances of the UI kit's components, in their own designs.
- UI kit components that are renamed or moved to another page, in a copy made before the UI kit was stamped. They aren't found, and the summary says so. Renamed pages are found by the components on them. Renaming a component back and running the migration again updates it.

Layers the user added inside a UI kit component are changed, as the rules apply to every layer in it.

To add a migration:

1. Write it in [src/plugin/migrate/migrations](./src/plugin/migrate/migrations), like [muted-colors.ts](./src/plugin/migrate/migrations/muted-colors.ts): the components to change, the rules, and the variables a config must have added first (`requires`). Give it an `id` that never changes.
2. Add it at the end of `MIGRATIONS` in [run-migrations.ts](./src/plugin/migrate/run-migrations.ts).
3. Test the rules, and run it on a copy of the UI kit from before the change. Compare the result with the updated UI kit.
4. Run it on a file with the user's own work too: a component of their own, a layer they added inside a UI kit component, and an instance with a color they changed. Check that only the second one changes.

### Finding the UI kit's pages

People may rename pages and components in their copy of the UI kit. A migration looks for each page in this order:

1. The page stamped with the migration's page name, e.g. `Dialog`.
2. The page with that name. Only letters and numbers are compared, without case, so `❖  Dialog`, `🛑 Dialog` and `dialog` are the same page, and so are `Avatar stack` and `AvatarStack`.
3. The page with the most of that page's components, if it has at least half of them and at least two, and one that no other page in the migration lists. `_Header` is on both the Dialog and Card pages, so it can't find a page on its own. A page with one component, e.g. Divider, isn't found this way, as the user may have a component of their own with that name. This loads the pages not found by 1 or 2, so it's only done when a page is missing.

On a page, a component is found by its stamp, or else by its name. If no component has the exact name, one that only differs in spaces and case is used, e.g. `Avatar Stack` for `Avatar stack`. Symbols count, as `_Header` and `Header` are different components. When a page has another name than the migration's, the summary says so, e.g. "Dialog (page ‘Modal’)".

### Pages the user chooses

The wizard doesn't show these questions at the moment, so pages and components that aren't found are skipped, and all pages found for one are updated. When one of the migration's pages isn't found, the plan asks which page it is, with the file's pages that have components on them. Skipping it is the default. On a page the user chose, the migration's components are found as on any page, and the user is asked about each one that isn't, with the page's components to choose from. When several pages are found for one, e.g. a duplicate kept as a backup, all of them are updated by default, and the user can choose which, or skip it. A skipped page is recorded as skipped, like one that wasn't found. The answers are sent with the plan, and aren't stored in the file.

Stamps are shared plugin data on the pages and components of the UI kit's source file ([stamps.ts](./src/plugin/stamps/stamps.ts)). They're copied with a duplicated file, so copies made after stamping are found even if both pages and components are renamed. A stamp only counts on the page or component it was made for, by its ID: duplicating a file keeps the IDs, but a page or component duplicated within a file gets a new one, so people's own copies aren't taken for the UI kit's. Before a release of the UI kit, stamp the source file: run the development build (`pnpm watch`) in the source file, and choose **Stamp UI kit** under **For maintainers** on the start page. It stamps the pages and components that don't have a stamp yet, and keeps existing stamps, so they stay the same when a page or component is renamed later. A migration lists its components by their stamps.

| Migration | What it does |
| --- | --- |
| `muted-colors` | Components no longer use the neutral color: borders, read-only fields and secondary text use the muted colors, and the rest the component's own color ([#5351](https://github.com/digdir/designsystemet/issues/5351)). |

### Features that are turned off

- **Stamp UI kit:** for maintainers, see [Finding the UI kit's pages](#finding-the-ui-kits-pages). Only in the development build (`pnpm watch`), like the import's timings.
- **Import with only a file upload:** an import step without the text field, with the config's themes as cards ([upload.tsx](./src/ui/wizard/import/upload.tsx)), to test on users against the usual one. **Switch import view** on the start page changes between them, until the plugin is closed. Only in the development build.

## Development

Build the plugin and rebuild it on changes, from the root of the repository:

```sh
pnpm watch:plugin
```

Then load it in the Figma desktop app: **Plugins → Development → Import plugin from manifest…**, and choose [manifest.json](./manifest.json) in this folder. Figma uses the files in `dist`, so run the plugin again after a rebuild to get the changes.

Other scripts, run in this folder:

| Script | Does |
| --- | --- |
| `pnpm build` | Builds the plugin to `dist` |
| `pnpm test` | Runs the tests |
| `pnpm types` | Type checks |
| `pnpm zip` | Builds the plugin and zips it with the manifest, named with the time it was made, e.g. `designsystemet-figma-plugin-2026-12-14-153012.zip`. Replaces the last one |

### Code

- [src/plugin](./src/plugin): runs in Figma and reads and writes the file. [code.ts](./src/plugin/code.ts) handles the messages from the UI.
  - [session](./src/plugin/session): plans and applies, saves a version first, and notes an Apply that didn't finish.
  - [engine](./src/plugin/engine): what import and migrate share, e.g. the plan's questions, the file's fingerprint, and pausing so Figma can repaint.
  - [import](./src/plugin/import): builds tokens from the config with the CLI, and writes them to the file. [import-plan.ts](./src/plugin/import/import-plan.ts) plans it and [import-to-figma.ts](./src/plugin/import/import-to-figma.ts) applies it, with:
    - [tokens](./src/plugin/import/tokens): the config as a token model, without Figma.
    - [file](./src/plugin/import/file): the file's variables and styles as plain data, and which ones the import made.
    - [variables](./src/plugin/import/variables) and [styles](./src/plugin/import/styles): planning and writing variables, and text and effect styles.
  - [migrate](./src/plugin/migrate): updates the layers in a copy of the UI kit, see [Migrations](#migrations).
  - [stamps](./src/plugin/stamps): marks the UI kit's pages, so migrations find them.
- [src/ui](./src/ui): the plugin window, in React with Designsystemet. It's built into one HTML file, as Figma requires.
  - [home](./src/ui/home), [about](./src/ui/about) and [wizard](./src/ui/wizard): the views. In the wizard, [use-wizard.ts](./src/ui/wizard/use-wizard.ts) has the state and what the buttons do, [wizard.tsx](./src/ui/wizard/wizard.tsx) shows the step, and each step's parts are beside it, e.g. [log](./src/ui/wizard/log).
  - [components](./src/ui/components): parts several views use, e.g. the before/after lines.
  - [lib](./src/ui/lib): messages to the plugin, and copying to the clipboard.
  - Styles are CSS modules beside their component. [app.css](./src/ui/app.css) and [layout.module.css](./src/ui/layout.module.css) have what the whole window uses.
- [src/types.ts](./src/types.ts): the messages between the UI and the plugin.

## Testing in Figma

Import a config into an empty file, and into a file that has had an earlier import. The configs in the root of the repository, e.g. [designsystemet.config.json](../../designsystemet.config.json), work for this. Then check:

1. **Variables:** all collections and modes are there, and no variable refers to one that's missing.
2. **Scopes:** draw a rectangle. The semantic color variables are suggested for the fill, and the border radius variables for the corner radius.
3. **Text styles:** every typography style is there, and its font family, font weight and font size are bound to variables.
4. **Effect styles:** every shadow is there.
5. **Code syntax:** edit a variable in the Semantic collection. Its code syntax for Web is the CSS variable, e.g. `var(--ds-color-background-default)`.
6. **Importing again:** import the same config again with **Import**. The import log says "Nothing was changed.", and Timings says no variable values were written. Timings are only shown in the development build (`pnpm watch`).
7. **Colors:** in a copy of the UI kit, import a config with other colors. The Color modes are the config's colors, with its first color first. Layers that had a Color mode still have one.
8. **Migrations:** in a copy of the UI kit from before a migration, click **Migrate**. The migration's card says it isn't applied. Choose it: in a file without the variables it needs, the import step comes next. Check the preview, and click **Show** on a component: Figma goes to its page, selects it and zooms to it. Apply it, and compare the components with the updated UI kit. Run **Migrate** again: the migration is listed as applied, and running it again finds nothing to change.
9. **Undo:** after a migration, Undo in Figma once takes back all of it.
10. **An Apply that doesn't finish:** start an import, and close the plugin while it applies. Open it again and choose **Import** or **Migrate**: the first step says the last update didn't finish, and names the saved version. Apply, or click **Don't show again**: it's gone the next time.

## Versions and publishing

The plugin is versioned with the code packages and published to Figma Community together with the UI kit. See [the Figma README](../README.md) for how to document changes and publish a new version.
