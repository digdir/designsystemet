import { describe, expect, it } from 'vitest';
import { describeValue } from '../../engine/describe-value';
import type { Pause } from '../../engine/pause';
import type { VariableState } from '../file/file-state';
import { createImportLog } from '../log';
import {
  logVariableChanges,
  logVariableChangesOf,
  resolvedValues,
} from './variable-changes';

const noPause: Pause = async () => {};

const red = { r: 1, g: 0, b: 0, a: 1 };
const blue = { r: 0, g: 0, b: 1, a: 1 };
const green = { r: 0, g: 1, b: 0, a: 1 };
const alias = (id: string): VariableAlias => ({ type: 'VARIABLE_ALIAS', id });

type Modes = Array<[modeId: string, name: string]>;
type Entry = {
  name: string;
  collection: string;
  values: Record<string, VariableValue>;
  scopes?: VariableScope[];
  managed?: boolean;
  codeSyntax?: string;
};

/** Variables as the import makes them: Color points to Theme, which points to Color scheme. */
function state(
  variables: Record<string, Entry>,
  collections: Record<string, [name: string, modes: Modes]> = {
    color: [
      'Color',
      [
        ['accent', 'accent'],
        ['danger', 'danger'],
      ],
    ],
    theme: ['Theme', [['digdir', 'digdir']]],
    scheme: [
      'Color scheme',
      [
        ['light', 'Light'],
        ['dark', 'Dark'],
      ],
    ],
  },
): VariableState {
  return {
    collections: new Map(
      Object.entries(collections).map(([id, [name, modes]]) => [
        id,
        {
          id,
          name,
          modes: modes.map(([modeId, name]) => ({ modeId, name })),
          defaultModeId: modes[0]?.[0] ?? '',
          managedModeIds: modes.map(([modeId]) => modeId),
        },
      ]),
    ),
    variables: new Map(
      Object.entries(variables).map(([id, entry]) => [
        id,
        {
          id,
          name: entry.name,
          collectionId: entry.collection,
          // Only the log's tests use these states, and it doesn't read the type.
          resolvedType: 'COLOR',
          codeSyntaxWeb: entry.codeSyntax ?? null,
          scopes: entry.scopes ?? [],
          managed: entry.managed ?? true,
          valuesByMode: entry.values,
        },
      ]),
    ),
  };
}

const colors = (accentLight = red): Record<string, Entry> => ({
  'scheme-accent': {
    name: 'digdir/accent/1',
    collection: 'scheme',
    values: { light: accentLight, dark: blue },
  },
  'scheme-danger': {
    name: 'digdir/danger/1',
    collection: 'scheme',
    values: { light: green, dark: green },
  },
  'theme-accent': {
    name: 'color/accent/background-default',
    collection: 'theme',
    values: { digdir: alias('scheme-accent') },
  },
  'theme-danger': {
    name: 'color/danger/background-default',
    collection: 'theme',
    values: { digdir: alias('scheme-danger') },
  },
  background: {
    name: 'background-default',
    collection: 'color',
    scopes: ['ALL_SCOPES'],
    values: { accent: alias('theme-accent'), danger: alias('theme-danger') },
  },
});

const valuesOf = (current: VariableState, id: string) =>
  [
    ...resolvedValues(
      current,
      current.variables.get(id) as NonNullable<
        ReturnType<VariableState['variables']['get']>
      >,
    ).values(),
  ].map(({ label, value }) => [label, value]);

const deleted = (name: string) => ({
  action: 'deleted',
  kind: 'variable',
  collection: 'Color',
  name,
});

async function changes(
  before: VariableState,
  after: VariableState,
  unwritten = new Set<string>(),
) {
  const log = createImportLog();
  await logVariableChanges(before, after, unwritten, log, noPause);
  return log.changes;
}

describe('resolvedValues', () => {
  it('follows aliases through every collection, naming the modes of collections with more than one', () => {
    expect(valuesOf(state(colors()), 'background')).toEqual([
      ['accent · Light', red],
      ['accent · Dark', blue],
      ['danger · Light', green],
      ['danger · Dark', green],
    ]);
  });

  it('names the theme when there are several', () => {
    const current = state(
      {
        ...colors(),
        'theme-accent': {
          name: 'color/accent/background-default',
          collection: 'theme',
          values: { digdir: alias('scheme-accent'), other: red },
        },
      },
      {
        color: [
          'Color',
          [
            ['accent', 'accent'],
            ['danger', 'danger'],
          ],
        ],
        theme: [
          'Theme',
          [
            ['digdir', 'digdir'],
            ['other', 'other'],
          ],
        ],
        scheme: [
          'Color scheme',
          [
            ['light', 'Light'],
            ['dark', 'Dark'],
          ],
        ],
      },
    );
    expect(valuesOf(current, 'background').slice(0, 3)).toEqual([
      ['accent · digdir · Light', red],
      ['accent · digdir · Dark', blue],
      ['accent · other', red],
    ]);
  });

  it('has no value for an alias to a missing variable, or one that leads back to itself', () => {
    const current = state(
      {
        a: { name: 'a', collection: 'size', values: { md: alias('b') } },
        b: { name: 'b', collection: 'size', values: { md: alias('a') } },
        c: { name: 'c', collection: 'size', values: { md: alias('gone') } },
      },
      { size: ['Size', [['md', 'md']]] },
    );
    expect(valuesOf(current, 'a')).toEqual([['Value', undefined]]);
    expect(valuesOf(current, 'c')).toEqual([['Value', undefined]]);
  });
});

describe('logVariableChanges', () => {
  it('logs a variable designers use when a value it ends up with changes, not the hidden ones in between', async () => {
    expect(await changes(state(colors()), state(colors(green)))).toEqual([
      {
        action: 'updated',
        kind: 'variable',
        collection: 'Color',
        name: 'color/accent/background-default',
        values: [
          {
            field: 'Light',
            from: { text: '#FF0000', color: 'rgb(255 0 0 / 1)' },
            to: { text: '#00FF00', color: 'rgb(0 255 0 / 1)' },
          },
        ],
      },
    ]);
  });

  it('logs a changed code syntax, once for a Color variable', async () => {
    const before = colors();
    before.background.codeSyntax = 'var(--old)';
    const after = colors();
    after.background.codeSyntax = 'var(--ds-color-background-default)';
    expect(await changes(state(before), state(after))).toEqual([
      {
        action: 'updated',
        kind: 'variable',
        collection: 'Color',
        name: 'color/accent/background-default',
        values: [
          {
            field: 'Code syntax',
            from: { text: 'var(--old)' },
            to: { text: 'var(--ds-color-background-default)' },
          },
        ],
      },
    ]);
  });

  it('logs nothing when no value changes', async () => {
    expect(await changes(state(colors()), state(colors()))).toEqual([]);
  });

  it('logs nothing when a value only changes too little to show, e.g. in a color’s last decimals', async () => {
    const almostRed = { r: 0.9999999, g: 0.0000001, b: 0, a: 1 };
    expect(await changes(state(colors()), state(colors(almostRed)))).toEqual(
      [],
    );
  });

  it('logs a variable the import takes over as updated, not created', async () => {
    const before = colors();
    before.background.managed = false;
    expect(await changes(state(before), state(colors()))).toEqual([]);
    expect(await changes(state(before), state(colors(green)))).toEqual([
      expect.objectContaining({
        action: 'updated',
        name: 'color/accent/background-default',
      }),
    ]);
  });

  it('logs nothing for a variable that only gets or loses its scopes', async () => {
    const hidden = colors();
    hidden.background.scopes = [];
    expect(await changes(state(hidden), state(colors()))).toEqual([]);
    expect(await changes(state(colors()), state(hidden))).toEqual([]);
  });

  it('logs new and deleted variables, but not hidden ones or the user’s own', async () => {
    const before = state({
      ...colors(),
      old: {
        name: 'old',
        collection: 'color',
        scopes: ['ALL_SCOPES'],
        values: { accent: red, danger: red },
      },
    });
    const after = state({
      ...colors(),
      hidden: { name: 'hidden', collection: 'scheme', values: {} },
      own: {
        name: 'own',
        collection: 'color',
        scopes: ['ALL_SCOPES'],
        managed: false,
        values: { accent: red, danger: red },
      },
      new: {
        name: 'new',
        collection: 'color',
        scopes: ['ALL_SCOPES'],
        values: { accent: blue, danger: alias('scheme-danger') },
      },
    });
    expect(await changes(before, after)).toEqual([
      deleted('color/accent/old'),
      deleted('color/danger/old'),
      {
        action: 'created',
        kind: 'variable',
        collection: 'Color',
        name: 'color/accent/new',
        values: [
          {
            field: 'Value',
            to: { text: '#0000FF', color: 'rgb(0 0 255 / 1)' },
          },
        ],
      },
      {
        action: 'created',
        kind: 'variable',
        collection: 'Color',
        name: 'color/danger/new',
        values: [
          {
            field: 'Light',
            to: { text: '#00FF00', color: 'rgb(0 255 0 / 1)' },
          },
          { field: 'Dark', to: { text: '#00FF00', color: 'rgb(0 255 0 / 1)' } },
        ],
      },
    ]);
  });

  it('logs the colors in a new color as created, and those of a deleted one as deleted', async () => {
    const withColors = (names: string[]): Record<string, [string, Modes]> => ({
      color: ['Color', names.map((name) => [name, name])],
      theme: ['Theme', [['digdir', 'digdir']]],
      scheme: [
        'Color scheme',
        [
          ['light', 'Light'],
          ['dark', 'Dark'],
        ],
      ],
    });
    const variables = colors();
    variables.background.values = {
      accent: alias('theme-accent'),
      danger: alias('theme-danger'),
      brand: alias('theme-danger'),
    };
    const before = state(variables, withColors(['accent', 'danger']));
    const after = state(variables, withColors(['accent', 'brand']));
    expect(await changes(before, after)).toEqual([
      deleted('color/danger/background-default'),
      expect.objectContaining({
        action: 'created',
        name: 'color/brand/background-default',
        values: [
          {
            field: 'Light',
            to: { text: '#00FF00', color: 'rgb(0 255 0 / 1)' },
          },
          { field: 'Dark', to: { text: '#00FF00', color: 'rgb(0 255 0 / 1)' } },
        ],
      }),
    ]);
  });

  it('leaves out the colors in the Semantic collection, as they are the same as in Color', async () => {
    const collections: Record<string, [string, Modes]> = {
      color: ['Color', [['accent', 'accent']]],
      semantic: ['Semantic', [['semantic', 'Semantic']]],
    };
    const semantic = (value: VariableValue): Record<string, Entry> => ({
      color: {
        name: 'color/accent/text-default',
        collection: 'semantic',
        scopes: ['ALL_SCOPES'],
        values: { semantic: value },
      },
      focus: {
        name: 'color/focus/inner',
        collection: 'semantic',
        scopes: ['ALL_SCOPES'],
        values: { semantic: value },
      },
    });
    expect(
      await changes(
        state(semantic(red), collections),
        state(semantic(blue), collections),
      ),
    ).toEqual([
      expect.objectContaining({
        collection: 'Semantic',
        name: 'color/focus/inner',
      }),
    ]);
  });

  describe('when a variable’s aliases now go through other collections', () => {
    const scheme = (name: string): [string, Modes] => [
      name,
      [
        ['light', 'Light'],
        ['dark', 'Dark'],
      ],
    ];
    const surface = (value: VariableValue): Record<string, Entry> => ({
      surface: {
        name: 'surface',
        collection: 'tokens',
        scopes: ['ALL_SCOPES'],
        values: { t: value },
      },
    });
    const fields = async (before: VariableState, after: VariableState) =>
      (await changes(before, after)).flatMap((change) =>
        'values' in change
          ? (change.values ?? []).map(({ field, from, to }) => [
              field,
              from?.text ?? null,
              to?.text ?? null,
            ])
          : [],
      );

    it('logs the values it got, not only that the old one is gone', async () => {
      const tokens = { tokens: ['Tokens', [['t', 't']]] as [string, Modes] };
      const before = state(surface(red), tokens);
      const after = state(
        {
          ...surface(alias('light-dark')),
          'light-dark': {
            name: 'surface',
            collection: 'scheme',
            values: { light: blue, dark: green },
          },
        },
        { ...tokens, scheme: scheme('Color scheme') },
      );
      expect(await fields(before, after)).toEqual([
        ['Light', null, '#0000FF'],
        ['Dark', null, '#00FF00'],
        ['Value', '#FF0000', null],
      ]);
    });

    it('compares values in modes with the same name', async () => {
      const collections = {
        tokens: ['Tokens', [['t', 't']]] as [string, Modes],
        old: scheme('Old scheme'),
        new: scheme('Color scheme'),
      };
      const target = (collection: string, light: RGBA) => ({
        [collection]: {
          name: 'surface',
          collection,
          values: { light, dark: green },
        },
      });
      const before = state(
        { ...surface(alias('old')), ...target('old', red) },
        collections,
      );
      const after = state(
        { ...surface(alias('new')), ...target('new', blue) },
        collections,
      );
      expect(await fields(before, after)).toEqual([
        ['Light', '#FF0000', '#0000FF'],
      ]);
    });
  });

  it('logs a variable replaced as its type changed as updated', async () => {
    const collections = { size: ['Size', [['md', 'md']]] as [string, Modes] };
    const before = state(
      {
        x: {
          name: 'gap',
          collection: 'size',
          scopes: ['GAP'],
          values: { md: '4' },
        },
      },
      collections,
    );
    const after = state(
      {
        y: {
          name: 'gap',
          collection: 'size',
          scopes: ['GAP'],
          values: { md: 4 },
        },
      },
      collections,
    );
    expect(await changes(before, after)).toEqual([
      expect.objectContaining({
        action: 'updated',
        name: 'gap',
        values: [{ field: 'Value', from: { text: '4' }, to: { text: '4' } }],
      }),
    ]);
  });

  it('leaves out the values in a new mode, as the mode is logged', async () => {
    const collections: Record<string, [string, Modes]> = {
      color: [
        'Color',
        [
          ['accent', 'accent'],
          ['danger', 'danger'],
        ],
      ],
      theme: ['Theme', [['digdir', 'digdir']]],
      scheme: [
        'Color scheme',
        [
          ['light', 'Light'],
          ['dark', 'Dark'],
        ],
      ],
    };
    const after = state(colors(), {
      ...collections,
      scheme: [
        'Color scheme',
        [
          ['light', 'Light'],
          ['dark', 'Dark'],
          ['contrast', 'Contrast'],
        ],
      ],
    });
    expect(await changes(state(colors(), collections), after)).toEqual([]);
  });

  it('shows no value where a new variable has Figma’s default instead of one from the config', async () => {
    const collections = { size: ['Size', [['md', 'md']]] as [string, Modes] };
    const after = state(
      {
        x: {
          name: 'gap',
          collection: 'size',
          scopes: ['GAP'],
          values: { md: 0 },
        },
      },
      collections,
    );
    expect(
      await changes(state({}, collections), after, new Set(['x|md'])),
    ).toEqual([
      expect.objectContaining({
        action: 'created',
        values: [{ field: 'Value', to: undefined }],
      }),
    ]);
  });
});

describe('logVariableChangesOf', () => {
  const sized = (variables: Record<string, number>) =>
    state(
      Object.fromEntries(
        Object.entries(variables).map(([name, value]) => [
          name,
          {
            name,
            collection: 'size',
            scopes: ['GAP'] as VariableScope[],
            values: { md: value },
          },
        ]),
      ),
      { size: ['Size', [['md', 'md']]] },
    );

  it('logs what the import changed', async () => {
    const log = createImportLog();
    await logVariableChangesOf(
      sized({ gap: 4 }),
      async () => {},
      () => new Set(),
      async () => sized({ gap: 8 }),
      log,
      noPause,
    );
    expect(log.changes).toEqual([
      expect.objectContaining({ action: 'updated', name: 'gap' }),
    ]);
  });

  it('logs a new variable that failed before its value was written without that value', async () => {
    const log = createImportLog();
    await expect(
      logVariableChangesOf(
        sized({}),
        async () => {
          throw new Error('Import failed');
        },
        () => new Set(['new|md']),
        async () => sized({ new: 0 }),
        log,
        noPause,
      ),
    ).rejects.toThrow('Import failed');
    expect(log.changes).toEqual([
      expect.objectContaining({
        action: 'created',
        name: 'new',
        values: [{ field: 'Value', to: describeValue(undefined) }],
      }),
    ]);
  });

  it('logs what the import deleted and created before it failed, and throws its error', async () => {
    const log = createImportLog();
    const error = new Error('Sync failed');
    await expect(
      logVariableChangesOf(
        sized({ old: 4 }),
        async () => {
          throw error;
        },
        () => new Set(),
        async () => sized({ new: 8 }),
        log,
        noPause,
      ),
    ).rejects.toBe(error);
    expect(log.changes).toEqual([
      expect.objectContaining({ action: 'deleted', name: 'old' }),
      expect.objectContaining({ action: 'created', name: 'new' }),
    ]);
  });

  it('shows no progress detail after the import fails, as its error is named after the last one', async () => {
    const details: string[] = [];
    const pause: Pause = async (detail) => {
      if (detail) details.push(detail());
    };
    await expect(
      logVariableChangesOf(
        sized({ old: 4 }),
        async () => {
          throw new Error('Sync failed');
        },
        () => new Set(),
        async (read) => {
          await read(() => 'Reading');
          return sized({ new: 8 });
        },
        createImportLog(),
        pause,
      ),
    ).rejects.toThrow('Sync failed');
    expect(details).toEqual([]);
  });

  it('keeps an import that worked when listing its changes fails, with a warning', async () => {
    const log = createImportLog();
    await logVariableChangesOf(
      sized({ gap: 4 }),
      async () => {},
      () => new Set(),
      async () => {
        throw new Error('Read failed');
      },
      log,
      noPause,
    );
    expect(log.warnings).toEqual([
      'Couldn’t list the variables that changed: Read failed',
    ]);
  });

  it('throws the import’s error when reading the variables after it fails too', async () => {
    const error = new Error('Sync failed');
    await expect(
      logVariableChangesOf(
        sized({}),
        async () => {
          throw error;
        },
        () => new Set(),
        async () => {
          throw new Error('Read failed');
        },
        createImportLog(),
        noPause,
      ),
    ).rejects.toBe(error);
  });
});
