import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma, type FakeFigma } from '../../../test/fake-figma';
import type { Pause } from '../../engine/pause';
import { readVariables } from '../file/file-state';
import {
  isManaged,
  managedModeIds,
  markManaged,
  setManagedModeIds,
} from '../file/ownership';
import { createImportLog, type ImportLog } from '../log';
import type { CollectionSpec, VariableSpec } from '../tokens/collection-specs';
import type { ValueSpec } from '../tokens/types';
import { planVariables } from './variable-plan';
import { createVariableApply } from './variable-sync';

const noPause: Pause = async () => {};

let fake: FakeFigma;

function useFakeFigma(options?: Parameters<typeof createFakeFigma>[0]) {
  fake = createFakeFigma(options);
  vi.stubGlobal('figma', fake.api);
}

beforeEach(() => useFakeFigma());
afterEach(() => {
  vi.unstubAllGlobals();
});

/** Plans from the file as it is, and applies the plan. */
async function sync(
  specs: CollectionSpec[],
  log: ImportLog = createImportLog(),
) {
  const apply = createVariableApply(
    planVariables(specs, await readVariables(noPause)),
  );
  await apply.run(log, noPause);
  return apply;
}

const spec = (
  name: string,
  modeNames: string[],
  variables: VariableSpec[] = [],
): CollectionSpec => ({
  name,
  modeNames,
  variables: new Map(variables.map((variable) => [variable.name, variable])),
});

const color = (
  name: string,
  values: Record<string, ValueSpec>,
): VariableSpec => ({
  name,
  type: 'COLOR',
  codeSyntax: null,
  scopes: [],
  valuesByMode: new Map(Object.entries(values)),
});

/** A collection an earlier import made, with these modes. */
function importedCollection(name: string, modes: string[]) {
  const collection = fake.api.variables.createVariableCollection(name);
  collection.renameMode(collection.modes[0].modeId, modes[0]);
  for (const mode of modes.slice(1)) collection.addMode(mode);
  setManagedModeIds(
    collection,
    collection.modes.map((mode) => mode.modeId),
  );
  return collection;
}

const modeNames = (collection: { modes: Array<{ name: string }> }) =>
  collection.modes.map((mode) => mode.name);

const blue = { r: 0, g: 0, b: 1, a: 1 };
const red = { r: 1, g: 0, b: 0, a: 1 };

describe('modes', () => {
  it('keeps the modes it made marked when a later change fails', async () => {
    useFakeFigma({ modeLimit: 2 });
    const collection = fake.api.variables.createVariableCollection('Theme');
    // As the import marks the mode Figma gives a collection it creates.
    setManagedModeIds(collection, [collection.modes[0].modeId]);

    await expect(
      sync([spec('Theme', ['light', 'dark', 'contrast'])]),
    ).rejects.toThrow('Limited to 2 modes only');

    // The renamed "Mode 1" and the added "dark" are the import's, so a later import can remove them.
    expect(modeNames(collection)).toEqual(['light', 'dark']);
    expect(managedModeIds(collection)).toEqual(
      new Set(collection.modes.map((mode) => mode.modeId)),
    );
  });

  it.each([
    { from: ['a', 'b'], to: ['a', 'c'] },
    { from: ['a', 'b'], to: ['c', 'd'] },
  ])(
    'replaces modes in a collection at the mode limit: $from -> $to',
    async ({ from, to }) => {
      useFakeFigma({ modeLimit: 2 });
      const collection = importedCollection('Theme', from);

      await sync([spec('Theme', to)]);

      expect(modeNames(collection)).toEqual(to);
    },
  );

  it('forgets the modes it removed once every change is done', async () => {
    const collection = importedCollection('Theme', ['light', 'old']);

    await sync([spec('Theme', ['light'])]);

    expect(modeNames(collection)).toEqual(['light']);
    expect(managedModeIds(collection)).toEqual(
      new Set([collection.modes[0].modeId]),
    );
  });

  it('renames the mode Figma gives a collection it creates', async () => {
    await sync([spec('Theme', ['light', 'dark'])]);

    const [collection] = fake.collections;
    expect(modeNames(collection)).toEqual(['light', 'dark']);
    expect(managedModeIds(collection)).toEqual(
      new Set(collection.modes.map((mode) => mode.modeId)),
    );
  });

  it('keeps an unmarked "Mode 1" in a collection made by hand with a name from the config', async () => {
    const madeByHand = fake.api.variables.createVariableCollection('Theme');
    const log = createImportLog();

    await sync([spec('Theme', ['light', 'dark'])], log);

    expect(modeNames(madeByHand)).toEqual(['Mode 1', 'light', 'dark']);
    expect(managedModeIds(madeByHand)).toEqual(
      new Set(madeByHand.modes.slice(1).map((mode) => mode.modeId)),
    );
    expect(log.warnings).toEqual([]);
    expect(log.kept).toEqual([
      "Kept 1 mode in Theme that isn't in the config and wasn't created by this plugin: Mode 1",
    ]);
  });
});

describe('variables', () => {
  it('marks a new variable before writing its values, so a failed write leaves it marked', async () => {
    importedCollection('Size', ['medium']);
    const create = fake.api.variables.createVariable;
    fake.api.variables.createVariable = (...args) => {
      const variable = create(...args);
      variable.setValueForMode = () => {
        throw new Error('Figma closed the plugin');
      };
      return variable;
    };

    await expect(
      sync([
        spec(
          'Size',
          ['medium'],
          [
            {
              name: 'size/base',
              type: 'FLOAT',
              codeSyntax: null,
              scopes: [],
              valuesByMode: new Map([['medium', { kind: 'raw', value: 18 }]]),
            },
          ],
        ),
      ]),
    ).rejects.toThrow('Figma closed the plugin');

    expect(fake.variables.map((variable) => isManaged(variable))).toEqual([
      true,
    ]);
  });

  it('writes only the values that differ, and knows which values new variables were left without', async () => {
    const collection = importedCollection('Color', ['Light']);
    const [light] = collection.modes;
    const accent = fake.api.variables.createVariable(
      'color/accent',
      collection,
      'COLOR',
    );
    accent.setValueForMode(light.modeId, red);
    markManaged(accent as unknown as Variable);
    const specs = [
      spec(
        'Color',
        ['Light'],
        [
          color('color/accent', { Light: { kind: 'raw', value: blue } }),
          color('color/link', {
            Light: { kind: 'alias', collection: 'Color', name: 'color/accent' },
          }),
          // The target isn't in the config, so the value isn't written and Figma's default is left.
          color('color/broken', {
            Light: {
              kind: 'alias',
              collection: 'Color',
              name: 'color/missing',
            },
          }),
        ],
      ),
    ];
    fake.resetWrites();
    const log = createImportLog();

    const apply = await sync(specs, log);

    const link = apply.lookup().get('Color::color/link');
    const broken = apply.lookup().get('Color::color/broken');
    expect(accent.valuesByMode).toEqual({ [light.modeId]: blue });
    expect(link?.valuesByMode).toEqual({
      [light.modeId]: { type: 'VARIABLE_ALIAS', id: accent.id },
    });
    expect(fake.writes.values).toBe(2);
    // So the log doesn't show Figma's default as its value.
    expect(apply.unwritten()).toEqual(
      new Set([`${broken?.id}|${light.modeId}`]),
    );
    expect(log.warnings).toEqual([
      'Missing alias target Color/color/missing for Color/color/broken',
    ]);

    fake.resetWrites();
    await sync(specs);
    expect(fake.writes.values).toBe(0);
  });

  it('knows that a new variable gets no value in a mode the user made', async () => {
    // Not the Color collection, whose modes all come from the config.
    const collection = importedCollection('Color scheme', ['Light']);
    const mine = collection.addMode('mine');

    const apply = await sync([
      spec(
        'Color scheme',
        ['Light'],
        [color('color/accent', { Light: { kind: 'raw', value: blue } })],
      ),
    ]);

    const accent = apply.lookup().get('Color scheme::color/accent');
    expect(apply.unwritten()).toEqual(new Set([`${accent?.id}|${mine}`]));
  });
});
