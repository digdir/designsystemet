# @digdir/designsystemet-language-server

A language server that suggests class names, attributes and values in HTML and templates, from a manifest of what the CSS responds to, and the CSS variables of the theme. It is not published yet.

- In `class=""` it suggests the class names of the components.
- On an element with the class name of a component, it suggests the attributes of that component, such as `data-variant` for `ds-button`, and after them the attributes every element takes, such as `data-color`.
- In the value of an attribute it suggests the values, as that component has them.
- Hovering a class name or an attribute shows its description.
- A value the attribute does not take on that component gets a warning, with a quick fix for each value it does take. A deprecated attribute gets a hint that editors show as struck through.
- Where a CSS variable is written, such as in `var(--ds-)`, it suggests the variables of the theme and of the components, with colors shown as colors. Hovering a variable shows its values. This works in CSS, in a `style` attribute and in a string.

Only what is certain gets a warning. A value from an expression does not, and neither does an attribute the manifest does not know, as any `data-*` attribute is valid.

It reads the opening tag around the cursor and nothing else, so it works the same in HTML, JSX, Vue, Svelte, Astro and Angular templates, and in a file that is half written.

## Class names

The class names of an element are read from `class`, `className`, `:class`, `class:list`, `class:name`, `[class.name]` and `[ngClass]`, also when they are strings in an expression such as `className={cl('ds-button', big && 'big')}`.

With CSS Modules, `className={styles.submit}` is followed to the style file, when it is imported with a relative path. The element is a button when the class composes one:

```css
.submit {
  composes: ds-button from global;
}
```

## The manifest

For each file, the server uses the closest `designsystemet.manifest.json` in or above the folder of the file. Create one with `npx @digdir/designsystemet manifest`. If there is none, it uses the manifest of the `@digdir/designsystemet-css` that is installed for that folder. The manifest is read again when it has changed.

In its initialization options an editor can give:

| Option | What it does |
| --- | --- |
| `manifest` | Path to a manifest to use for all files. |
| `fallbackManifest` | Path to a manifest to use where none is found. |
| `validate` | `false` to give no warnings. |
| `variables` | CSS files to read the variables of the theme from, as paths or globs. |
| `fallbackVariables` | CSS files to read the variables of the theme from where no theme is found. |
| `fallbackComponents` | CSS files to read the variables of the components from where `@digdir/designsystemet-css` is not installed. |

## The variables

For each file, the variables of the theme are read from the CSS that the closest `designsystemet.config.json` in or above its folder has built. If there is none, they are read from the theme of the installed `@digdir/designsystemet-css`. The `--dsc-*` variables of the components are read from the CSS of that package. The files are read again when they have changed.

## Using it in an editor

Every editor that supports the [Language Server Protocol](https://microsoft.github.io/language-server-protocol/) can use the server. The editor needs to know three things: the command that starts the server, which files to ask it about, and the options above if you need them.

For VS Code and editors built on it, use [the extension](../vscode/README.md) instead. It has the server in it.

### The command

The server is not on npm yet, so for now it is run from this repository. Build it from the root:

```sh
pnpm install
pnpm build:css
pnpm build:cli
pnpm --filter @digdir/designsystemet-language-server build
```

The command is then this, with an absolute path:

```sh
node <path to packages/language-server>/dist/bin/designsystemet-language-server.js --stdio
```

When the package is published, the command is `designsystemet-language-server --stdio` after `npm install --global @digdir/designsystemet-language-server`.

Unlike the extension, the server has no manifest or theme of its own. A project without `@digdir/designsystemet-css` installed needs a `designsystemet.manifest.json`, or the options above, to get suggestions.

The examples below are written from the documentation of each editor, and have not been tried yet.

### Neovim

For version 0.11 and later, in `init.lua`:

```lua
vim.lsp.config('designsystemet', {
  cmd = { 'node', '<path to packages/language-server>/dist/bin/designsystemet-language-server.js', '--stdio' },
  filetypes = { 'html', 'css', 'scss', 'javascriptreact', 'typescriptreact', 'vue', 'svelte', 'astro' },
  root_markers = { 'package.json', '.git' },
  init_options = { validate = true },
})
vim.lsp.enable('designsystemet')
```

### Helix

In `languages.toml`. `language-servers` replaces the servers Helix uses for a language, so list those too. `hx --health html` shows which they are.

```toml
[language-server.designsystemet]
command = "node"
args = ["<path to packages/language-server>/dist/bin/designsystemet-language-server.js", "--stdio"]

[[language]]
name = "html"
language-servers = ["vscode-html-language-server", "designsystemet"]

[[language]]
name = "tsx"
language-servers = ["typescript-language-server", "designsystemet"]
```

### Sublime Text

Install the [LSP](https://lsp.sublimetext.io) package, and add the server to its settings:

```json
{
  "clients": {
    "designsystemet": {
      "enabled": true,
      "command": ["node", "<path to packages/language-server>/dist/bin/designsystemet-language-server.js", "--stdio"],
      "selector": "text.html | source.css | source.jsx | source.tsx"
    }
  }
}
```

### IntelliJ, WebStorm and other JetBrains IDEs

Install the [LSP4IJ](https://github.com/redhat-developer/lsp4ij) plugin, and [add a language server](https://github.com/redhat-developer/lsp4ij/blob/main/docs/UserDefinedLanguageServer.md) in its settings. Give the command above, and in the Mappings tab the file name patterns to use it for, such as `*.html`, `*.tsx`, `*.vue` and `*.css`.

### Zed

Zed gets new language servers from extensions, and there is none for this server yet.

## Distributing it

- **The server** is distributed as an npm package. To publish it, remove `private` in `package.json`, add `"publishConfig": { "access": "public" }` as the other packages have, and add a changeset. Add it to `fixed` in `.changeset/config.json` if it should have the same version as the others. The code it uses from `@digdir/designsystemet` is bundled, so that can stay a dev dependency. Then remove the notes about it not being published from this file.
- **Neovim, Helix and Sublime Text** need nothing more than the npm package and the settings above. Neovim users can be spared the settings if the server is added to [nvim-lspconfig](https://github.com/neovim/nvim-lspconfig).
- **JetBrains IDEs** work with LSP4IJ and the settings above. A plugin of our own in the JetBrains Marketplace would spare users that.
- **Zed** needs an extension that installs the npm package and starts it.
- **VS Code** has its own steps in [the README of the extension](../vscode/README.md#publishing-it).

## For other tools

The suggestions and warnings come from functions in `@digdir/designsystemet` that know nothing about editors. `designsystemet lint` uses the same ones, and so can a lint plugin:

```ts
import { complete, hover, readManifest, validate } from '@digdir/designsystemet/manifest';

const manifest = readManifest(JSON.parse(json));
const suggestions = complete(manifest, text, offset);
const warnings = validate(manifest, text);
```
