import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createVariablesLoader, findVariableFiles } from './load-variables.ts';
import { completeVariables, hoverVariable, readVariables } from './variables.ts';

const workspace = path.resolve(import.meta.dirname, '../../tests/manifest/workspace');
const theme = path.join(workspace, 'theme', 'my-theme.css');
const variables = readVariables(fs.readFileSync(theme, 'utf8'));
// A project of its own, to install packages in and change files
const project = fs.mkdtempSync(path.join(os.tmpdir(), 'designsystemet-variables-'));
const write = (name: string, text: string) => {
  const file = path.join(project, name);

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
};

/** The text and the place of the cursor, which is written as | */
const at = (source: string) => [source.replace('|', ''), source.indexOf('|')] as const;
const suggest = (source: string) => completeVariables(variables, ...at(source));
const labels = (source: string) => suggest(source).map(({ label }) => label);
const choose = (source: string, label: string) => {
  const [text] = at(source);
  const { insert, range } = suggest(source).find((suggestion) => suggestion.label === label) ?? {
    insert: '<none>',
    range: { start: 0, end: 0 },
  };

  return text.slice(0, range.start) + insert + text.slice(range.end);
};

afterAll(() => fs.rmSync(project, { recursive: true, force: true }));

describe('readVariables', () => {
  it('reads each variable with its values and where it has them', () => {
    expect(variables.map(({ name }) => name)).toEqual([
      '--ds-color-accent-base-default',
      '--ds-color-accent-text-default',
      '--ds-color-base-default',
      '--ds-size',
      '--ds-size--md',
      '--_ds-size-unit',
      '--ds-size-4',
    ]);
    expect(variables[0].values).toEqual([
      { value: '#0062ba', selector: ':root, [data-color-scheme="light"]' },
      { value: '#74a5e2', selector: '[data-color-scheme="dark"]' },
      { value: '#74a5e2', selector: '@media (prefers-color-scheme: dark) [data-color-scheme="auto"]' },
    ]);
  });

  it('reads CSS that is half written, and values over several lines', () => {
    expect(readVariables('a { --one: 1; --two:\n  calc(1px +\n  2px) !important; --thr')).toEqual([
      { name: '--one', values: [{ value: '1', selector: 'a' }] },
      { name: '--two', values: [{ value: 'calc(1px + 2px)', selector: 'a' }] },
    ]);
    expect(readVariables('a { --last: 1 } b { color: red; --empty:; }')).toEqual([
      { name: '--last', values: [{ value: '1', selector: 'a' }] },
    ]);
  });
});

describe('completeVariables', () => {
  it('suggests variables where one is being written', () => {
    const all = [
      '--ds-color-accent-base-default',
      '--ds-color-accent-text-default',
      '--ds-color-base-default',
      '--ds-size',
      '--ds-size--md',
      '--ds-size-4',
    ];

    expect(labels('a { color: var(|) }')).toEqual(all);
    expect(labels('a { color: var(--|) }')).toEqual(all);
    expect(labels('a { color: var( --ds-s|) }')).toEqual(['--ds-size', '--ds-size--md', '--ds-size-4']);
    expect(labels('a { --ds-color-b| }')).toEqual(['--ds-color-base-default']);
    expect(labels('<p style="color: var(--ds-color-b|)">')).toEqual(['--ds-color-base-default']);
    expect(labels('<p style={{ color: "var(--ds-color-b|)" }}>')).toEqual(['--ds-color-base-default']);
    expect(labels('<p class="bg-[--ds-size-4|]">')).toEqual(['--ds-size-4']);
  });

  it('suggests nothing where no variable is written, or none starts as what is written', () => {
    expect(labels('a { color: | }')).toEqual([]);
    expect(labels('a { color: -| }')).toEqual([]);
    expect(labels('a { color: var(--my-|) }')).toEqual([]);
    expect(labels('for (;;) i--|')).toEqual([]);
    expect(labels('const a = b--ds|')).toEqual([]);
    expect(labels('npx designsystemet --dry|')).toEqual([]);
    expect(labels('a { color: var(--_|) }')).toEqual([]);
  });

  it('replaces the whole name that is there', () => {
    expect(choose('a { color: var(--ds-co|lor-old) }', '--ds-color-base-default')).toBe(
      'a { color: var(--ds-color-base-default) }',
    );
    expect(choose('a { color: var(|) }', '--ds-size-4')).toBe('a { color: var(--ds-size-4) }');
  });

  it('suggests nothing for dashes that are a comment, a flag or code', () => {
    expect(labels('<!--|')).toEqual([]);
    expect(labels('<!--ds|')).toEqual([]);
    expect(labels('<!-- note --|')).toEqual([]);
    expect(labels('a |--')).toEqual([]);
    expect(labels('npx run --d|')).toEqual([]);
    expect(labels('let i = 0; --d|')).toEqual([]);
    expect(labels('a { --d| }')).toEqual([]);
    // Enough of the name, or in var(), says that it is a variable
    expect(labels('a { --ds| }').length).toBe(6);
    expect(labels('a { color: var(--d|) }').length).toBe(6);
    expect(hoverVariable(variables, ...at('<!--ds-si|ze-4'))).toBeUndefined();
  });

  it('says what a variable is, and shows a color when it is one, also through another variable', () => {
    const [base, text, alias, size, toggle, four] = suggest('a { color: var(--|) }');

    expect(base).toMatchObject({
      kind: 'color',
      documentation: '#0062ba',
      detail: '#0062ba',
      sort: '0--ds-color-accent-base-default',
    });
    expect(text).toMatchObject({ kind: 'color', documentation: 'rgb(0 40 80)' });
    expect(alias).toMatchObject({
      kind: 'color',
      documentation: '#0062ba',
      detail: 'var(--ds-color-accent-base-default)',
    });
    expect(size).toMatchObject({ kind: 'variable', detail: 'var(--ds-size--md)' });
    expect(toggle.sort).toBe('2--ds-size--md');
    expect(four).toMatchObject({
      kind: 'variable',
      documentation: '`calc(var(--_ds-size-unit) * 4)` in `:root, [data-size]`',
    });
  });
});

describe('hoverVariable', () => {
  it('shows the values of a variable, with where it has them', () => {
    const [text, offset] = at('a { color: var(--ds-color-acc|ent-base-default) }');
    const found = hoverVariable(variables, text, offset);

    expect(found && text.slice(found.range.start, found.range.end)).toBe('--ds-color-accent-base-default');
    expect(found?.contents).toBe(
      [
        '`#0062ba` in `:root, [data-color-scheme="light"]`',
        '`#74a5e2` in `[data-color-scheme="dark"]`',
        '`#74a5e2` in `@media (prefers-color-scheme: dark) [data-color-scheme="auto"]`',
      ].join('\n\n'),
    );
    expect(hoverVariable(variables, ...at('a { color: var(--my-o|wn) }'))).toBeUndefined();
    expect(hoverVariable(variables, ...at('a { col|or: red }'))).toBeUndefined();
  });
});

describe('findVariableFiles', () => {
  const css = 'node_modules/@digdir/designsystemet-css';

  it('finds the themes a config has built, but not their Tailwind files', () => {
    expect(findVariableFiles(path.join(workspace, 'src'))).toEqual([theme]);
  });

  it('finds the theme and the components of the installed CSS package when no theme is built', () => {
    const defaultTheme = write(`${css}/dist/theme/designsystemet.css`, ':root { --ds-size-4: 1rem }');
    const components = write(`${css}/dist/src/index.css`, '.ds-button { --dsc-button-gap: var(--ds-size-4) }');
    const src = path.join(project, 'src');

    fs.mkdirSync(src);
    expect(findVariableFiles(src)).toEqual([defaultTheme, components]);

    // A config that writes to the default folder, with comments as the CLI allows
    write('designsystemet.config.json', '{\n  // Only themes\n  "themes": {},\n}');
    expect(findVariableFiles(src)).toEqual([defaultTheme, components]);

    const built = write('designsystemet/mine.css', ':root { --ds-color-mine-base-default: #f00 }');
    expect(findVariableFiles(src)).toEqual([built, components]);
    expect(findVariableFiles(src, [defaultTheme])).toEqual([defaultTheme, components]);

    // Comments and commas in every place the CLI allows, and what looks like them in a text
    write(
      'designsystemet.config.json',
      '{\n  /* The outputs */\n  "output": [\n    { "type": "css", "dir": "out // not a comment, }" }, // CSS\n    "types",\n  ],\n}\n',
    );
    const odd = write('out // not a comment, }/odd.css', ':root { --ds-odd: 1 }');
    expect(findVariableFiles(src)).toEqual([odd, components]);
    write('designsystemet.config.json', '{}');
  });
});

describe('createVariablesLoader', () => {
  it('puts the variables of the files together, and reads a file again when it has changed', () => {
    const src = path.join(project, 'src');
    const load = createVariablesLoader();
    const names = () => load(src).map(({ name }) => name);

    expect(names()).toEqual(['--ds-color-mine-base-default', '--dsc-button-gap']);
    expect(load(src)).toBe(load(src));

    const built = write('designsystemet/mine.css', ':root { --ds-color-other-base-default: #0f0 }');
    fs.utimesSync(built, new Date(), new Date(Date.now() + 5000));
    expect(names()).toEqual(['--ds-color-other-base-default', '--dsc-button-gap']);
  });

  it('uses the fallback where no files are found', () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'designsystemet-none-'));
    const load = createVariablesLoader({ fallback: { theme: [theme] } });

    expect(load(empty).length).toBe(7);
    expect(createVariablesLoader()(empty)).toEqual([]);

    // A project with a theme of its own, but without the CSS package, gets only the components from the fallback
    const components = path.join(empty, 'components.css');
    fs.writeFileSync(components, '.ds-button { --dsc-button-gap: 1px }');
    fs.writeFileSync(path.join(empty, 'designsystemet.config.json'), '{}');
    fs.mkdirSync(path.join(empty, 'designsystemet'));
    fs.writeFileSync(path.join(empty, 'designsystemet', 'mine.css'), ':root { --ds-mine: 1 }');
    expect(
      createVariablesLoader({ fallback: { theme: [theme], components: [components] } })(empty).map(({ name }) => name),
    ).toEqual(['--ds-mine', '--dsc-button-gap']);
    fs.rmSync(empty, { recursive: true });
  });
});
