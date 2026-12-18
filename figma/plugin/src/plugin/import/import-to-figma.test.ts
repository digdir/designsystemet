// These tests record what the import does, run against a stand-in for Figma (src/test/fake-figma.ts). Where its
// behaviour is known to be wrong, the test says so.

import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma, type FakeFigma } from '../../test/fake-figma';
import { isManaged, managedModeIds, markManaged } from './file/ownership';
import {
  applyImport,
  importToFigma,
  planImportInFile,
} from './import-to-figma';
import { createImportLog, type ImportLog } from './log';
import { createTokenModel } from './tokens/create-token-model';

type Colors = Record<string, string>;

const config = (colors: Colors, fontFamily?: string): string =>
  JSON.stringify({
    themes: {
      test: { colors, ...(fontFamily ? { typography: { fontFamily } } : {}) },
    },
  });

const COLORS: Colors = { accent: '#0062BA', neutral: '#24272B' };

let fake: FakeFigma;

function useFakeFigma(options?: Parameters<typeof createFakeFigma>[0]) {
  fake = createFakeFigma(options);
  vi.stubGlobal('figma', fake.api);
}

beforeEach(() => useFakeFigma());
afterEach(() => {
  vi.unstubAllGlobals();
});

async function runImport(
  configText: string,
  log: ImportLog = createImportLog(),
): Promise<ImportLog> {
  await importToFigma(await createTokenModel(configText), log);
  return log;
}

/** The log's changes, counted, e.g. `created variable in Color: 19`. */
function countChanges(log: ImportLog): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const change of log.changes) {
    const key = `${change.action} ${change.kind}${change.collection ? ` in ${change.collection}` : ''}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/** Each collection's modes, in Figma's order. The first one is the default. */
const modesOf = (): Record<string, string[]> =>
  Object.fromEntries(
    fake.collections.map((collection) => [
      collection.name,
      collection.modes.map((mode) => mode.name),
    ]),
  );

const collectionNamed = (name: string) => {
  const collection = fake.collections.find((item) => item.name === name);
  if (!collection) throw new Error(`No collection named ${name}`);
  return collection;
};

const variableNamed = (collection: string, name: string) => {
  const { id } = collectionNamed(collection);
  const variable = fake.variables.find(
    (item) => item.variableCollectionId === id && item.name === name,
  );
  if (!variable) throw new Error(`No variable ${collection}/${name}`);
  return variable;
};

/** Everything the import made is marked as its own, so a later import can remove or replace it. */
function expectAllMarked(): void {
  expect(fake.variables.filter((variable) => !isManaged(variable))).toEqual([]);
  for (const collection of fake.collections) {
    expect(managedModeIds(collection)).toEqual(
      new Set(collection.modes.map((mode) => mode.modeId)),
    );
  }
  expect(fake.textStyles.every(isManaged)).toBe(true);
  expect(fake.effectStyles.every(isManaged)).toBe(true);
}

describe('importToFigma', () => {
  it('creates the collections, modes, variables and styles in an empty file', async () => {
    const log = await runImport(config(COLORS));

    // Probably wrong: Color scheme gets Dark first, so Dark is the default. The UI kit has Light first.
    expect(modesOf()).toMatchInlineSnapshot(`
      {
        "Color": [
          "accent",
          "neutral",
          "info",
          "success",
          "warning",
          "danger",
        ],
        "Color scheme": [
          "Dark",
          "Light",
        ],
        "Semantic": [
          "Semantic",
        ],
        "Size": [
          "medium",
          "large",
          "small",
        ],
        "Theme": [
          "test",
        ],
        "Typography": [
          "Primary",
          "Secondary",
        ],
      }
    `);
    expect(countChanges(log)).toMatchInlineSnapshot(`
      {
        "created collection in Color": 1,
        "created collection in Color scheme": 1,
        "created collection in Semantic": 1,
        "created collection in Size": 1,
        "created collection in Theme": 1,
        "created collection in Typography": 1,
        "created effect-style": 5,
        "created mode in Color": 6,
        "created mode in Color scheme": 2,
        "created mode in Semantic": 1,
        "created mode in Size": 3,
        "created mode in Theme": 1,
        "created mode in Typography": 2,
        "created text-style": 22,
        "created variable in Semantic": 32,
        "created variable in Size": 10,
        "created variable in Theme": 4,
      }
    `);
    expect(log.warnings).toEqual([]);
    expect({
      textStyles: fake.textStyles.length,
      effectStyles: fake.effectStyles.length,
    }).toMatchInlineSnapshot(`
      {
        "effectStyles": 5,
        "textStyles": 22,
      }
    `);
    expectAllMarked();
  });

  it('changes nothing when the same config is imported again', async () => {
    await runImport(config(COLORS));
    fake.resetWrites();

    const log = await runImport(config(COLORS));

    expect(log.changes).toEqual([]);
    expect(log.warnings).toEqual([]);
    expect(fake.writes).toEqual({ values: 0, textStyles: 0, effectStyles: 0 });
  });

  it('adds a new color at the end, without moving the others, as only the first color’s place matters', async () => {
    await runImport(config(COLORS));

    const log = await runImport(
      config({ accent: '#0062BA', brand1: '#0D7A5F', neutral: '#24272B' }),
    );

    expect(modesOf()[FIGMA_COLLECTION.COLOR]).toMatchInlineSnapshot(`
      [
        "accent",
        "neutral",
        "info",
        "success",
        "warning",
        "danger",
        "brand1",
      ]
    `);
    expect(countChanges(log)).toMatchInlineSnapshot(`
      {
        "created mode in Color": 1,
      }
    `);
    expectAllMarked();
  });

  it('moves the colors before the config’s first color, and sets layers set to them to the new mode, but not layers in instances that follow them', async () => {
    await runImport(config(COLORS));
    const color = collectionNamed(FIGMA_COLLECTION.COLOR);
    const accent = color.modes.find((mode) => mode.name === 'accent');
    if (!accent) throw new Error('No accent mode');
    const [page] = fake.pages;
    const frame = fake.addLayer(page, 'Card');
    frame.setExplicitVariableModeForCollection(color, accent.modeId);
    // In an instance of a component with that frame: follows it, so it moves with it.
    const follows = fake.addLayer(page, 'Card', { id: `I9:9;${frame.id}` });
    follows.setExplicitVariableModeForCollection(color, accent.modeId);
    // Set to accent in the instance itself.
    const own = fake.addLayer(page, 'Badge', { id: 'I9:9;7:7' });
    own.setExplicitVariableModeForCollection(color, accent.modeId);

    const model = await createTokenModel(
      config({ neutral: '#24272B', accent: '#0062BA' }),
    );
    const plan = await planImportInFile(
      model,
      async () => {},
      async () => {},
    );
    // Set to accent after the preview: found when applying.
    const later = fake.addLayer(page, 'Alert');
    later.setExplicitVariableModeForCollection(color, accent.modeId);
    await applyImport(
      plan,
      createImportLog(),
      async () => {},
      async () => {},
    );

    expect(color.modes[0].name).toBe('neutral');
    const movedAccent = color.modes.find((mode) => mode.name === 'accent');
    expect(movedAccent?.modeId).not.toBe(accent.modeId);
    expect(frame.explicitVariableModes[color.id]).toBe(movedAccent?.modeId);
    expect(own.explicitVariableModes[color.id]).toBe(movedAccent?.modeId);
    expect(later.explicitVariableModes[color.id]).toBe(movedAccent?.modeId);
    // Follows the frame, so it isn't set itself.
    expect(follows.explicitVariableModes[color.id]).toBe(accent.modeId);
  });

  it('puts the colors in the CLI’s order, which has the severity colors last, as in the CSS', async () => {
    await runImport(
      config({
        forbruker: '#005151',
        neutral: '#D7D2CB',
        info: '#81B0D2',
        success: '#47D7AC',
        warning: '#F0EC74',
        danger: '#E1716D',
        naering: '#FF7F41',
      }),
    );

    expect(modesOf()[FIGMA_COLLECTION.COLOR]).toEqual([
      'forbruker',
      'neutral',
      'naering',
      'info',
      'success',
      'warning',
      'danger',
    ]);
  });

  it('moves every color when the config’s first color is new and the first color stays', async () => {
    await runImport(config(COLORS));

    const log = await runImport(
      config({ primary: '#0D7A5F', accent: '#0062BA', neutral: '#24272B' }),
    );

    expect(modesOf()[FIGMA_COLLECTION.COLOR][0]).toBe('primary');
    expect(countChanges(log)).toMatchInlineSnapshot(`
      {
        "created mode in Color": 1,
        "moved mode in Color": 6,
        "updated variable in Semantic": 2,
      }
    `);
    expectAllMarked();
  });

  it('moves every color at Figma’s mode limit, as it never has more modes than it ends with', async () => {
    useFakeFigma({ modeLimit: 7 });
    await runImport(config(COLORS));

    const log = await runImport(
      config({ primary: '#0D7A5F', accent: '#0062BA', neutral: '#24272B' }),
    );

    expect(modesOf()[FIGMA_COLLECTION.COLOR]).toEqual([
      'primary',
      'accent',
      'neutral',
      'info',
      'success',
      'warning',
      'danger',
    ]);
    expect(log.warnings).toEqual([]);
  });

  it('keeps the values of the user’s own variables in the colors it moves', async () => {
    await runImport(config(COLORS));
    const color = collectionNamed(FIGMA_COLLECTION.COLOR);
    const modeId = (name: string) =>
      color.modes.find((mode) => mode.name === name)?.modeId ?? '';
    const mine = fake.api.variables.createVariable('my/own', color, 'FLOAT');
    const alias = fake.api.variables.createVariable('my/alias', color, 'FLOAT');
    for (const [index, mode] of color.modes.entries()) {
      mine.setValueForMode(mode.modeId, index + 1);
    }
    alias.setValueForMode(
      modeId('neutral'),
      fake.api.variables.createVariableAlias(mine),
    );

    const log = await runImport(
      config({ primary: '#0D7A5F', accent: '#0062BA', neutral: '#24272B' }),
    );

    // primary is new, so it has the first mode's value, as Figma gives it.
    expect(
      Object.fromEntries(
        color.modes.map((mode) => [mode.name, mine.valuesByMode[mode.modeId]]),
      ),
    ).toEqual({
      primary: 1,
      accent: 1,
      neutral: 2,
      info: 3,
      success: 4,
      warning: 5,
      danger: 6,
    });
    expect(alias.valuesByMode[modeId('neutral')]).toEqual({
      type: 'VARIABLE_ALIAS',
      id: mine.id,
    });
    expect(log.warnings).toEqual([]);
  });

  it('makes the config’s first color the first mode when the theme’s colors are removed', async () => {
    await runImport(
      config({ accent: '#0062BA', brand1: '#0D7A5F', neutral: '#24272B' }),
    );

    const log = await runImport(
      config({ primary: '#0062BA', neutral: '#24272B' }),
    );

    // The first mode is Figma's default color, so it's primary, the config's first color, as in the CSS.
    expect(modesOf()[FIGMA_COLLECTION.COLOR]).toMatchInlineSnapshot(`
      [
        "primary",
        "neutral",
        "info",
        "success",
        "warning",
        "danger",
      ]
    `);
    expect(countChanges(log)).toMatchInlineSnapshot(`
      {
        "created mode in Color": 1,
        "deleted mode in Color": 2,
      }
    `);
    expectAllMarked();
  });

  it('replaces a variable it made when its type has changed', async () => {
    await runImport(config(COLORS));
    const old = variableNamed(FIGMA_COLLECTION.SIZE, 'font-size/1');
    const collection = collectionNamed(FIGMA_COLLECTION.SIZE);
    old.remove();
    // As if an earlier import had made it with another type.
    const earlier = fake.api.variables.createVariable(
      'font-size/1',
      collection,
      'STRING',
    );
    markManaged(earlier as unknown as Variable);

    const log = await runImport(config(COLORS));

    const replaced = variableNamed(FIGMA_COLLECTION.SIZE, 'font-size/1');
    expect(earlier.removed).toBe(true);
    expect(replaced.resolvedType).toBe('FLOAT');
    expect(isManaged(replaced)).toBe(true);
    expect(countChanges(log)).toMatchInlineSnapshot(`
      {
        "updated variable in Size": 1,
      }
    `);
    expect(log.warnings).toEqual([]);
  });

  it('keeps a variable made by hand with a name from the config and another type, and leaves the config’s out', async () => {
    await runImport(config(COLORS));
    const old = variableNamed(FIGMA_COLLECTION.SIZE, 'font-size/1');
    const collection = collectionNamed(FIGMA_COLLECTION.SIZE);
    old.remove();
    const mine = fake.api.variables.createVariable(
      'font-size/1',
      collection,
      'STRING',
    );

    const log = await runImport(config(COLORS));

    expect(mine.removed).toBe(false);
    expect(variableNamed(FIGMA_COLLECTION.SIZE, 'font-size/1')).toBe(mine);
    expect(log.warnings).toMatchInlineSnapshot(`
      [
        "Skipped variable Size/font-size/1 because a variable with that name, made by hand, is a STRING and not a FLOAT",
      ]
    `);
  });

  it('keeps “Mode 1” in a collection made by hand with a name from the config, and then fails at the text styles', async () => {
    fake.api.variables.createVariableCollection(FIGMA_COLLECTION.THEME);
    const log = createImportLog();

    // Probably wrong, if Figma does what the stand-in assumes: "Mode 1" stays first, so it's the default mode. The
    // import writes the font family only to the theme's mode, so the text styles bound to it get the empty value a new
    // variable has in "Mode 1", and the font " Regular" can't be loaded.
    await expect(runImport(config(COLORS), log)).rejects.toThrow(
      'unloaded font',
    );

    expect(modesOf()[FIGMA_COLLECTION.THEME]).toEqual(['Mode 1', 'test']);
    expect(log.warnings).toEqual([]);
    expect(log.kept).toMatchInlineSnapshot(`
      [
        "Kept 1 mode in Theme that isn't in the config and wasn't created by this plugin: Mode 1",
      ]
    `);
  });

  it('keeps the user’s own modes and variables in its collections', async () => {
    await runImport(config(COLORS));
    collectionNamed(FIGMA_COLLECTION.SIZE).addMode('mine');
    const color = collectionNamed(FIGMA_COLLECTION.COLOR);
    const mine = fake.api.variables.createVariable('my/own', color, 'COLOR');

    const log = await runImport(config(COLORS));

    expect(modesOf()[FIGMA_COLLECTION.SIZE]).toContain('mine');
    expect(mine.removed).toBe(false);
    expect(log.warnings).toEqual([]);
    expect(log.kept).toMatchInlineSnapshot(`
      [
        "Kept 1 mode in Size that isn't in the config and wasn't created by this plugin: mine",
        "Kept 1 variable in Color that isn't in the config and wasn't created by this plugin: my/own",
      ]
    `);
    expect(countChanges(log)).toMatchInlineSnapshot(`{}`);
  });

  it('treats every color as the import’s, as colors come from the config, so a fresh UI kit copy gets the config’s', async () => {
    // A copy of the UI kit: its colors were made with it, not by this plugin.
    const color = fake.api.variables.createVariableCollection(
      FIGMA_COLLECTION.COLOR,
    );
    const kitColors = ['accent', 'brand1', 'brand2', 'neutral', 'info'];
    color.renameMode(color.modes[0].modeId, kitColors[0]);
    for (const name of kitColors.slice(1)) color.addMode(name);
    const accent = color.modes[0];
    // A color added by hand goes too: colors come from the config.
    color.addMode('mine');

    const log = await runImport(
      config({ forbruker: '#005151', naering: '#FF7F41', neutral: '#D7D2CB' }),
    );

    // Only the first color's place matters: the kit's colors that stay keep theirs, and new ones are added after.
    expect(modesOf()[FIGMA_COLLECTION.COLOR]).toEqual([
      'forbruker',
      'neutral',
      'info',
      'naering',
      'success',
      'warning',
      'danger',
    ]);
    // The first color is renamed, so it stays first.
    expect(color.modes[0]).toEqual({
      modeId: accent.modeId,
      name: 'forbruker',
    });
    expect(log.warnings).toEqual([]);
    expectAllMarked();
  });

  it('changes the font in the variables and the text styles', async () => {
    await runImport(config(COLORS));

    const log = await runImport(config(COLORS, 'Roboto'));

    expect(
      fake.resolveDefault(variableNamed(FIGMA_COLLECTION.THEME, 'font-family')),
    ).toBe('Roboto');
    expect(
      new Set(fake.textStyles.map((style) => style.fontName.family)),
    ).toEqual(new Set(['Roboto']));
    expect(countChanges(log)).toMatchInlineSnapshot(`
      {
        "updated text-style": 22,
        "updated variable in Theme": 1,
      }
    `);
    expect(log.warnings).toEqual([]);
  });

  it('stops at Figma’s mode limit, with what it made so far marked as its own', async () => {
    useFakeFigma({ modeLimit: 4 });
    const log = createImportLog();

    await expect(runImport(config(COLORS), log)).rejects.toThrow(
      'Limited to 4 modes only',
    );

    expect(countChanges(log)).toMatchInlineSnapshot(`
      {
        "created collection in Color": 1,
        "created collection in Color scheme": 1,
        "created collection in Semantic": 1,
        "created collection in Size": 1,
        "created collection in Theme": 1,
        "created collection in Typography": 1,
        "created mode in Color": 4,
        "created mode in Color scheme": 2,
        "created mode in Semantic": 1,
        "created mode in Size": 3,
        "created mode in Theme": 1,
        "created mode in Typography": 2,
      }
    `);
    expectAllMarked();
  });
});
