import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startClient } from '../tests/client.ts';

const bin = path.resolve(
  import.meta.dirname,
  '../bin/designsystemet-language-server.ts',
);
const fixtures = path.resolve(
  import.meta.dirname,
  '../../cli/tests/manifest/workspace',
);
// A copy, as one test changes the manifest
const workspace = fs.mkdtempSync(
  path.join(os.tmpdir(), 'designsystemet-language-server-'),
);
const client = startClient(process.execPath, [bin, '--stdio']);
let version = 0;

/** Opens a file of the workspace in the editor, and gives its address and the place of some text in it */
function openFile(name: string, languageId: string) {
  const file = path.join(workspace, 'src', name);
  const text = fs.readFileSync(file, 'utf8');
  const textDocument = { uri: pathToFileURL(file).href };

  client.notify('textDocument/didOpen', {
    textDocument: { ...textDocument, languageId, version: ++version, text },
  });

  return {
    textDocument,
    /** The place right after some text */
    placeAfter: (search: string) => {
      if (!text.includes(search))
        throw new Error(`Found no ${search} in ${name}`);
      const lines = text
        .slice(0, text.indexOf(search) + search.length)
        .split('\n');
      return { line: lines.length - 1, character: lines.at(-1)?.length ?? 0 };
    },
  };
}

/** The next warnings the server sends for a file, which it does after each change */
async function waitForDiagnostics(uri: string) {
  for (let tries = 0; tries < 100; tries++) {
    const index = client.notifications.findIndex(
      ({ method, params }) =>
        method === 'textDocument/publishDiagnostics' &&
        (params as { uri: string }).uri === uri,
    );

    if (index !== -1)
      // biome-ignore lint/suspicious/noExplicitAny: What the server sends is checked by the tests
      return client.notifications.splice(index, 1)[0].params as any;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }

  throw new Error(`Got no warnings for ${uri}`);
}

beforeAll(async () => {
  fs.cpSync(fixtures, workspace, { recursive: true });
});
afterAll(() => {
  client.stop();
  fs.rmSync(workspace, { recursive: true, force: true });
});

describe('language server', () => {
  it('says what it can do', async () => {
    const { capabilities, serverInfo } = await client.request('initialize', {
      processId: process.pid,
      rootUri: pathToFileURL(workspace).href,
      workspaceFolders: [
        { uri: pathToFileURL(workspace).href, name: 'workspace' },
      ],
      capabilities: {
        textDocument: {
          completion: { completionItem: { snippetSupport: true } },
        },
      },
    });

    client.notify('initialized', {});
    expect(serverInfo.name).toBe('@digdir/designsystemet-language-server');
    expect(capabilities.completionProvider.triggerCharacters).toContain('"');
    expect(capabilities.hoverProvider).toBe(true);
  });

  it('suggests attributes for the class name of an element in HTML', async () => {
    const { textDocument, placeAfter } = openFile('page.html', 'html');
    const position = placeAfter('class="ds-button" ');
    const items = await client.request('textDocument/completion', {
      textDocument,
      position,
    });
    const icon = items.find(
      ({ label }: { label: string }) => label === 'data-icon',
    );

    expect(items.map(({ label }: { label: string }) => label)).toEqual([
      'data-count',
      'data-icon',
      'data-wide',
      'data-color',
      'data-size',
      'data-tooltip',
    ]);
    expect(icon).toMatchObject({
      sortText: '0data-icon',
      insertTextFormat: 1,
      textEdit: {
        newText: 'data-icon',
        range: { start: position, end: position },
      },
      documentation: {
        kind: 'markdown',
        value: 'Makes the button square, for a button with only an icon.',
      },
    });
  });

  it('suggests values and follows changes to the text', async () => {
    const { textDocument, placeAfter } = openFile('page.html', 'html');
    const position = placeAfter('<p data-color="');
    const items = await client.request('textDocument/completion', {
      textDocument,
      position,
    });

    expect(items.map(({ label }: { label: string }) => label)).toEqual([
      'accent',
      'neutral',
      'danger',
    ]);

    client.notify('textDocument/didChange', {
      textDocument: { ...textDocument, version: ++version },
      contentChanges: [
        {
          range: { start: placeAfter('<p '), end: placeAfter('<p ') },
          text: 'class="ds-alert" ',
        },
      ],
    });

    const changed = await client.request('textDocument/completion', {
      textDocument,
      position: {
        ...position,
        character: position.character + 'class="ds-alert" '.length,
      },
    });

    expect(changed.map(({ label }: { label: string }) => label)).toEqual([
      'info',
      'danger',
    ]);
  });

  it('follows a class name from CSS Modules in JSX', async () => {
    const { textDocument, placeAfter } = openFile('App.tsx', 'typescriptreact');
    const items = await client.request('textDocument/completion', {
      textDocument,
      position: placeAfter('className={styles.submit} '),
    });

    expect(items[2]).toMatchObject({
      label: 'data-variant',
      insertTextFormat: 2,
      textEdit: { newText: 'data-variant="${1|primary,secondary,tertiary|}"' },
    });
  });

  it('describes what is hovered', async () => {
    const { textDocument, placeAfter } = openFile('page.html', 'html');
    const found = await client.request('textDocument/hover', {
      textDocument,
      position: placeAfter('class="ds-bu'),
    });
    const nothing = await client.request('textDocument/hover', {
      textDocument,
      position: placeAfter('<ma'),
    });

    expect(found.contents).toEqual({
      kind: 'markdown',
      value: 'A button, or a link that looks like a button.',
    });
    expect(found.range).toEqual({
      start: { line: 2, character: 17 },
      end: { line: 2, character: 26 },
    });
    expect(nothing).toBeNull();
  });

  it('warns about what does not follow the manifest, and takes the warnings back', async () => {
    const uri = pathToFileURL(
      path.join(workspace, 'src', 'warnings.html'),
    ).href;
    const text =
      '<a class="ds-button" data-variant="big" data-wide>\n<p class="ds-alert" data-color="accent">';

    client.notify('textDocument/didOpen', {
      textDocument: { uri, languageId: 'html', version: ++version, text },
    });

    const { diagnostics } = await waitForDiagnostics(uri);

    expect(diagnostics).toEqual([
      {
        source: 'designsystemet',
        code: 'value',
        message:
          'data-variant can not be "big". Use "primary", "secondary" or "tertiary".',
        severity: 2,
        range: {
          start: { line: 0, character: 35 },
          end: { line: 0, character: 38 },
        },
      },
      {
        source: 'designsystemet',
        code: 'deprecated',
        message: 'data-wide is deprecated. Use `data-fullwidth` instead.',
        severity: 4,
        tags: [2],
        range: {
          start: { line: 0, character: 40 },
          end: { line: 0, character: 49 },
        },
      },
      expect.objectContaining({
        message: 'data-color can not be "accent". Use "info" or "danger".',
      }),
    ]);

    const actions = await client.request('textDocument/codeAction', {
      textDocument: { uri },
      range: diagnostics[2].range,
      context: { diagnostics: [diagnostics[2]] },
    });

    expect(actions).toEqual([
      {
        title: 'Change to "info"',
        kind: 'quickfix',
        diagnostics: [diagnostics[2]],
        edit: {
          changes: {
            [uri]: [{ range: diagnostics[2].range, newText: 'info' }],
          },
        },
      },
      expect.objectContaining({ title: 'Change to "danger"' }),
    ]);

    client.notify('textDocument/didChange', {
      textDocument: { uri, version: ++version },
      contentChanges: [
        { text: '<a class="ds-button" data-variant="primary">' },
      ],
    });
    expect((await waitForDiagnostics(uri)).diagnostics).toEqual([]);

    client.notify('textDocument/didChange', {
      textDocument: { uri, version: ++version },
      contentChanges: [{ text: '<a class="ds-button" data-variant="big">' }],
    });
    expect((await waitForDiagnostics(uri)).diagnostics.length).toBe(1);

    client.notify('textDocument/didClose', { textDocument: { uri } });
    expect((await waitForDiagnostics(uri)).diagnostics).toEqual([]);
  });

  it('suggests and describes the variables of the theme the project has built', async () => {
    const { textDocument, placeAfter } = openFile('styles.css', 'css');
    const items = await client.request('textDocument/completion', {
      textDocument,
      position: placeAfter('padding: var('),
    });
    const hovered = await client.request('textDocument/hover', {
      textDocument,
      position: placeAfter('var(--ds-color'),
    });

    expect(items.map(({ label }: { label: string }) => label)).toEqual([
      '--ds-color-accent-base-default',
      '--ds-color-accent-text-default',
      '--ds-color-base-default',
      '--ds-size',
      '--ds-size--md',
      '--ds-size-4',
    ]);
    expect(items[0]).toMatchObject({
      kind: 16,
      documentation: '#0062ba',
      detail: '#0062ba',
      sortText: '0--ds-color-accent-base-default',
    });
    expect(items[5]).toMatchObject({
      kind: 6,
      documentation: {
        kind: 'markdown',
        value: '`calc(var(--_ds-size-unit) * 4)` in `:root, [data-size]`',
      },
      textEdit: { newText: '--ds-size-4' },
    });
    expect(hovered.contents.value).toBe(
      '`rgb(0 40 80)` in `:root, [data-color-scheme="light"]`',
    );
  });

  it('reads the manifest again when it has changed', async () => {
    const file = path.join(workspace, 'designsystemet.manifest.json');
    const { textDocument, placeAfter } = openFile('page.html', 'html');

    fs.writeFileSync(
      file,
      fs.readFileSync(file, 'utf8').replaceAll('"accent"', '"brand"'),
    );
    fs.utimesSync(file, new Date(), new Date(Date.now() + 5000)); // A later time, also on a coarse file system

    const items = await client.request('textDocument/completion', {
      textDocument,
      position: placeAfter('<p data-color="'),
    });

    expect(items[0].label).toBe('brand');
    expect(client.errors()).toBe('');
  });
});
