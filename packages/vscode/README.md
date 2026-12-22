# Designsystemet for VS Code

Suggests class names, attributes, values and CSS variables from designsystemet.no. It is not published yet.

- In `class=""` it suggests the class names of the components.
- On an element with the class name of a component, it suggests the attributes of that component, such as `data-variant` for `ds-button`, and after them the attributes every element takes, such as `data-color`.
- In the value of an attribute it suggests the values, as that component has them.
- Hovering a class name or an attribute shows its description.
- A value the attribute does not take on that component gets a warning, with a quick fix for each value it does take. A deprecated attribute is struck through.
- Where a CSS variable is written, such as in `var(--ds-)`, it suggests the variables of your theme and of the components, with colors shown as colors. Hovering a variable shows its values.

The suggestions come from `@digdir/designsystemet-language-server`, which this extension starts when the first file it is for is opened.

## Your own components

Each file uses the closest `designsystemet.manifest.json` in or above its folder. Create one with `npx @digdir/designsystemet manifest` when you have changed or added components. Without one, the manifest of the installed `@digdir/designsystemet-css` is used, and without that, the one that comes with the extension.

## Your own theme

The variables are read from the CSS that the closest `designsystemet.config.json` in or above the folder of a file has built. Without one, the theme of the installed `@digdir/designsystemet-css` is used, and without that, the one that comes with the extension. If your theme is somewhere else, give its files in the `designsystemet.variables` setting.

## Settings

| Setting | What it does |
| --- | --- |
| `designsystemet.manifest` | Path to a manifest to use for all files, relative to the workspace folder. |
| `designsystemet.variables` | CSS files to read the variables of your theme from, as paths or globs relative to the workspace folder. |
| `designsystemet.validate` | Warn about values an attribute does not take on that component, and about deprecated attributes. On by default. |
| `designsystemet.languages` | The languages to give suggestions in. HTML, JSX, Vue, Svelte, Astro and CSS are among the defaults. |

## Running it from this repository

Install and build from the root of the repository. The order matters, as the extension bundles what it needs from the others:

```sh
pnpm install
pnpm build:css
pnpm build:cli
pnpm --filter @digdir/designsystemet-language-server build
pnpm --filter designsystemet-vscode build
```

Then open a project in a VS Code window with the extension loaded. Both paths must be absolute:

```sh
code --extensionDevelopmentPath=<path to packages/vscode> <path to a project>
```

If `code` is not found, run "Shell Command: Install 'code' command in PATH" from the command palette in VS Code.

To see that it works, open an HTML file, write `<button class="ds-button" >` and ask for suggestions before the `>`. `data-variant` should be among the first. If not, look in the Output panel under "Designsystemet".

After a change, build the packages you changed and the extension again, and run "Developer: Reload Window".

`pnpm --filter designsystemet-vscode test:vscode` runs `tests/suite.cjs` inside VS Code, in its own profile. It uses the VS Code at `VSCODE_PATH`, and downloads one when that is not set.

## Sharing it as a file

A `.vsix` file can be installed without publishing anything. Build as above, then package it from `packages/vscode` with [vsce](https://github.com/microsoft/vscode-vsce):

```sh
pnpm dlx @vscode/vsce package --no-dependencies --out designsystemet.vsix
```

`--no-dependencies` is needed as vsce does not support pnpm, and is safe as everything is bundled in `dist`. vsce warns that there is no license file, as it is in the root of the repository.

Install the file with "Extensions: Install from VSIX..." in the command palette, or with:

```sh
code --install-extension designsystemet.vsix
```

Editors built on VS Code, such as Cursor and VSCodium, can install the same file.

## Publishing it

There are two places to publish: the [Visual Studio Marketplace](https://marketplace.visualstudio.com/vscode) for VS Code, and [Open VSX](https://open-vsx.org) for most editors built on it. Before the first time:

- Create the publisher in the Marketplace and the namespace in Open VSX. Both must match `publisher` in `package.json`, where `digdir` is a placeholder until then.
- Set a `version` in `package.json`. Each version can only be published once.
- Copy the `LICENSE` file into this folder, and add it to `.vscodeignore` as `!LICENSE`.
- Remove "It is not published yet" at the top of this file, which is shown as the page of the extension.

Then package it as above, and publish the same file to both. See [Publishing Extensions](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) for how to sign in:

```sh
pnpm dlx @vscode/vsce publish --packagePath designsystemet.vsix
pnpm dlx ovsx publish designsystemet.vsix
```

The release workflow of this repository does not do this yet.

## Other editors

Editors that are not built on VS Code use the language server directly. See the [README of the language server](https://github.com/digdir/designsystemet/tree/main/packages/language-server#using-it-in-an-editor).
