// Runs inside VS Code. Asks the editor for suggestions and hovers, as a user typing would get them.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function openFile(file) {
  const document = await vscode.workspace.openTextDocument(file);
  const text = document.getText();

  await vscode.window.showTextDocument(document);

  return {
    uri: document.uri,
    placeAfter: (search) => {
      assert.ok(text.includes(search), `Found no ${search} in ${file}`);
      return document.positionAt(text.indexOf(search) + search.length);
    },
  };
}

/** The suggestions at a place. The server starts when a file is opened, so this asks until `expected` is there. */
async function complete(uri, position, expected) {
  let labels = [];

  for (let tries = 0; tries < 50; tries++) {
    const { items } = await vscode.commands.executeCommand(
      'vscode.executeCompletionItemProvider',
      uri,
      position,
    );
    const found = items.find(
      (item) => (item.label.label ?? item.label) === expected,
    );

    labels = items.map((item) => item.label.label ?? item.label);
    if (found) return { labels, found };
    await sleep(200);
  }

  assert.fail(`Got no ${expected} among: ${labels.join(', ')}`);
}

/** The warnings from the extension for a file, once there are `count` of them */
async function waitForDiagnostics(uri, count) {
  let found = [];

  for (let tries = 0; tries < 50; tries++) {
    found = vscode.languages
      .getDiagnostics(uri)
      .filter(({ source }) => source === 'designsystemet');
    if (found.length === count) return found;
    await sleep(200);
  }

  assert.fail(
    `Got ${found.length} warnings, not ${count}: ${found.map(({ message }) => message).join(' ')}`,
  );
}

async function hover(uri, position) {
  const hovers = await vscode.commands.executeCommand(
    'vscode.executeHoverProvider',
    uri,
    position,
  );

  return hovers.flatMap(({ contents }) =>
    contents.map((content) => content.value ?? content),
  );
}

exports.run = async () => {
  const [{ uri: folder }] = vscode.workspace.workspaceFolders;
  const html = await openFile(path.join(folder.fsPath, 'src', 'page.html'));

  // Attributes of the component, from the manifest of the workspace
  const attributes = await complete(
    html.uri,
    html.placeAfter('class="ds-button" '),
    'data-icon',
  );
  assert.ok(attributes.labels.includes('data-color'));
  assert.ok(
    !attributes.labels.includes('data-variant'),
    'data-variant is on the element',
  );
  assert.match(attributes.found.documentation.value, /Makes the button square/);

  // Values
  const values = await complete(
    html.uri,
    html.placeAfter('<p data-color="'),
    'accent',
  );
  assert.deepStrictEqual(values.labels.slice(0, 3), [
    'accent',
    'neutral',
    'danger',
  ]);

  // Class names and hover
  const classes = await complete(
    html.uri,
    html.placeAfter('class="ds-button'),
    'ds-button',
  );
  assert.match(
    classes.found.documentation.value ?? classes.found.documentation,
    /A button/,
  );
  assert.ok(
    (await hover(html.uri, html.placeAfter('class="ds-bu'))).some((text) =>
      /A button/.test(text),
    ),
  );
  assert.ok(
    (await hover(html.uri, html.placeAfter('data-var'))).some((text) =>
      /The visual weight/.test(text),
    ),
  );

  // JSX, with a class name from CSS Modules, inserted as a snippet with its values
  const tsx = await openFile(path.join(folder.fsPath, 'src', 'App.tsx'));
  const variant = await complete(
    tsx.uri,
    tsx.placeAfter('className={styles.submit} '),
    'data-variant',
  );
  assert.strictEqual(
    variant.found.insertText.value,
    'data-variant="${1|primary,secondary,tertiary|}"',
  );

  // A file in a project without a manifest gets the one that comes with the extension
  const lone = path.join(
    process.env.DESIGNSYSTEMET_TEST_DIR,
    'lone',
    'index.html',
  );
  fs.mkdirSync(path.dirname(lone));
  fs.writeFileSync(
    lone,
    '<div class="ds-alert" data-color="">\n<div class="">\n',
  );
  const other = await openFile(lone);
  const colors = await complete(
    other.uri,
    other.placeAfter('data-color="'),
    'warning',
  );
  assert.deepStrictEqual(colors.labels.slice(0, 4), [
    'info',
    'success',
    'warning',
    'danger',
  ]);
  await complete(other.uri, other.placeAfter('<div class="'), 'ds-popover');

  // Variables of the theme the project has built, with a color shown as one
  const styles = await openFile(path.join(folder.fsPath, 'src', 'styles.css'));
  const built = await complete(
    styles.uri,
    styles.placeAfter('padding: var('),
    '--ds-color-accent-base-default',
  );
  assert.strictEqual(built.found.kind, vscode.CompletionItemKind.Color);
  assert.strictEqual(built.found.documentation, '#0062ba');
  assert.ok(built.labels.includes('--ds-size-4'));
  assert.ok(
    (await hover(styles.uri, styles.placeAfter('var(--ds-color'))).some(
      (text) => /rgb\(0 40 80\)/.test(text),
    ),
  );

  // A file in a project without a theme gets the variables that come with the extension, also in a style attribute
  const inline = path.join(
    process.env.DESIGNSYSTEMET_TEST_DIR,
    'lone',
    'inline.html',
  );
  fs.writeFileSync(
    inline,
    '<p style="color: var(--ds-color-neutral-)">\n<p style="gap: var(--dsc-button-)">\n',
  );
  const styled = await openFile(inline);
  await complete(
    styled.uri,
    styled.placeAfter('var(--ds-color-neutral-'),
    '--ds-color-neutral-text-default',
  );
  await complete(
    styled.uri,
    styled.placeAfter('var(--dsc-button-'),
    '--dsc-button-gap',
  );

  // The variables setting is used instead of the theme that is found
  const settings = vscode.workspace.getConfiguration('designsystemet');
  await settings.update(
    'variables',
    ['theme/*.css'],
    vscode.ConfigurationTarget.Workspace,
  );
  await complete(
    styled.uri,
    styled.placeAfter('var(--ds-'),
    '--ds-tailwind-only',
  );
  await settings.update(
    'variables',
    undefined,
    vscode.ConfigurationTarget.Workspace,
  );

  // The manifest setting is used for all files, after the server has started again
  await settings.update(
    'manifest',
    'designsystemet.manifest.json',
    vscode.ConfigurationTarget.Workspace,
  );
  const changed = await complete(
    other.uri,
    other.placeAfter('data-color="'),
    'info',
  );
  assert.deepStrictEqual(changed.labels.slice(0, 2), ['info', 'danger']);

  // Warnings, with quick fixes, for what does not follow the manifest
  const wrong = path.join(
    process.env.DESIGNSYSTEMET_TEST_DIR,
    'lone',
    'wrong.html',
  );
  fs.writeFileSync(
    wrong,
    '<a class="ds-button" data-variant="big" data-wide>\n',
  );
  const warned = await openFile(wrong);
  const [value, deprecated] = await waitForDiagnostics(warned.uri, 2);
  assert.strictEqual(
    value.message,
    'data-variant can not be "big". Use "primary", "secondary" or "tertiary".',
  );
  assert.strictEqual(value.severity, vscode.DiagnosticSeverity.Warning);
  assert.strictEqual(value.source, 'designsystemet');
  assert.deepStrictEqual(deprecated.tags, [vscode.DiagnosticTag.Deprecated]);

  const fixes = await vscode.commands.executeCommand(
    'vscode.executeCodeActionProvider',
    warned.uri,
    value.range,
  );
  const ours = fixes.filter(({ title }) => title.startsWith('Change to'));
  assert.deepStrictEqual(
    ours.map(({ title }) => title),
    ['Change to "primary"', 'Change to "secondary"', 'Change to "tertiary"'],
  );
  await vscode.workspace.applyEdit(ours[1].edit);
  const [, onlyDeprecated] = [
    vscode.window.activeTextEditor.document.getText(),
    await waitForDiagnostics(warned.uri, 1),
  ];
  assert.match(
    vscode.window.activeTextEditor.document.getText(),
    /data-variant="secondary"/,
  );
  assert.match(onlyDeprecated[0].message, /data-wide is deprecated/);

  // No warnings when they are turned off
  await settings.update(
    'validate',
    false,
    vscode.ConfigurationTarget.Workspace,
  );
  await waitForDiagnostics(warned.uri, 0);
  await settings.update('validate', true, vscode.ConfigurationTarget.Workspace);
  await waitForDiagnostics(warned.uri, 1);

  // Not in a language that is not in the setting
  const css = path.join(
    process.env.DESIGNSYSTEMET_TEST_DIR,
    'lone',
    'style.txt',
  );
  fs.writeFileSync(css, '<div class="ds-alert" data-color="">\n');
  const text = await openFile(css);
  const { items } = await vscode.commands.executeCommand(
    'vscode.executeCompletionItemProvider',
    text.uri,
    text.placeAfter('data-color="'),
  );
  assert.ok(
    !items.some((item) => item.label === 'info'),
    'No suggestions in plain text',
  );
};
