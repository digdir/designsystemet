// The preview, made from the plan alone, must list what the import then does. For each scenario, the file is set up,
// the import is previewed, and then it runs for real; the two logs must match.

import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma, type FakeFigma } from '../../test/fake-figma';
import type { Pause } from '../engine/pause';
import { readFileState, readVariables } from './file/file-state';
import { markManaged } from './file/ownership';
import { planImport, previewImport } from './import-plan';
import { importToFigma } from './import-to-figma';
import { createImportLog, type ImportLog } from './log';
import { buildCollectionSpecs } from './tokens/collection-specs';
import { createTokenModel } from './tokens/create-token-model';
import { getTokenSetLookupOrder } from './tokens/resolver';
import { planVariables } from './variables/variable-plan';

const noPause: Pause = async () => {};

type Colors = Record<string, string>;
const config = (
  colors: Colors,
  {
    fontFamily,
    themes = ['test'],
  }: { fontFamily?: string; themes?: string[] } = {},
): string =>
  JSON.stringify({
    themes: Object.fromEntries(
      themes.map((theme) => [
        theme,
        { colors, ...(fontFamily ? { typography: { fontFamily } } : {}) },
      ]),
    ),
  });

const COLORS: Colors = { accent: '#0062BA', neutral: '#24272B' };

let fake: FakeFigma;
beforeEach(() => {
  fake = createFakeFigma();
  vi.stubGlobal('figma', fake.api);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const runImport = async (configText: string) => {
  await importToFigma(await createTokenModel(configText));
};

/** Swaps the Size collection's font-size/1 for a STRING variable with that name. */
function replaceFontSize(marked: boolean): void {
  const collection = fake.collections.find(
    (item) => item.name === FIGMA_COLLECTION.SIZE,
  );
  const old = fake.variables.find(
    (item) =>
      item.variableCollectionId === collection?.id &&
      item.name === 'font-size/1',
  );
  if (!collection || !old) throw new Error('No font-size/1');
  old.remove();
  const replacement = fake.api.variables.createVariable(
    'font-size/1',
    collection,
    'STRING',
  );
  if (marked) markManaged(replacement as unknown as Variable);
}

const variableChanges = (log: ImportLog) =>
  log.changes.filter((change) =>
    ['collection', 'mode', 'variable'].includes(change.kind),
  );

const scenarios: Array<{
  name: string;
  setup: () => Promise<void>;
  config: string;
  /** The import stops at the text styles, so only the variables can be compared. */
  failsAtTextStyles?: boolean;
}> = [
  { name: 'an empty file', setup: async () => {}, config: config(COLORS) },
  {
    name: 'the same config again',
    setup: () => runImport(config(COLORS)),
    config: config(COLORS),
  },
  {
    name: 'a color added',
    setup: () => runImport(config(COLORS)),
    config: config({
      accent: '#0062BA',
      brand1: '#0D7A5F',
      neutral: '#24272B',
    }),
  },
  {
    name: 'the theme’s colors removed',
    setup: () =>
      runImport(
        config({ accent: '#0062BA', brand1: '#0D7A5F', neutral: '#24272B' }),
      ),
    config: config({ primary: '#0062BA', neutral: '#24272B' }),
  },
  {
    name: 'a color’s value changed',
    setup: () => runImport(config(COLORS)),
    config: config({ accent: '#C01B1B', neutral: '#24272B' }),
  },
  {
    name: 'a font changed',
    setup: () => runImport(config(COLORS)),
    config: config(COLORS, { fontFamily: 'Roboto' }),
  },
  {
    name: 'a theme added',
    setup: () => runImport(config(COLORS)),
    config: config(COLORS, { themes: ['test', 'other'] }),
  },
  {
    name: 'a theme removed',
    setup: () => runImport(config(COLORS, { themes: ['test', 'other'] })),
    config: config(COLORS),
  },
  {
    name: 'a variable it made with another type',
    setup: async () => {
      await runImport(config(COLORS));
      replaceFontSize(true);
    },
    config: config(COLORS),
  },
  {
    name: 'a variable made by hand with another type',
    setup: async () => {
      await runImport(config(COLORS));
      replaceFontSize(false);
    },
    config: config(COLORS),
  },
  {
    name: 'a collection made by hand with “Mode 1”',
    setup: async () => {
      fake.api.variables.createVariableCollection(FIGMA_COLLECTION.THEME);
    },
    config: config(COLORS),
    failsAtTextStyles: true,
  },
  {
    name: 'styles it made that aren’t in the config, and styles made by hand',
    setup: async () => {
      await runImport(config(COLORS));
      const old = fake.api.createEffectStyle();
      old.name = 'shadow/old';
      markManaged(old as unknown as EffectStyle);
      const renamed = fake.effectStyles[0];
      renamed.name = 'My shadow';
      fake.api.createEffectStyle().name = 'Card shadow';
      fake.api.createTextStyle().name = 'typography/mine';
      fake.textStyles[0].name = 'My heading';
    },
    config: config(COLORS),
  },
  {
    name: 'the user’s own modes and variables',
    setup: async () => {
      await runImport(config(COLORS));
      const collection = fake.collections.find(
        (item) => item.name === FIGMA_COLLECTION.COLOR,
      );
      if (!collection) throw new Error('No Color collection');
      collection.addMode('mine');
      fake.api.variables.createVariable('my/own', collection, 'COLOR');
    },
    config: config({
      accent: '#0062BA',
      brand1: '#0D7A5F',
      neutral: '#24272B',
    }),
  },
];

describe('previewImport', () => {
  it.each(scenarios)(
    'lists what the import then does: $name',
    async ({ setup, config: configText, failsAtTextStyles }) => {
      await setup();
      const model = await createTokenModel(configText);
      const preview = createImportLog();
      await previewImport(
        planImport(model, await readFileState(noPause)),
        preview,
        noPause,
      );

      const actual = createImportLog();
      await importToFigma(model, actual).catch((error) => {
        if (!failsAtTextStyles) throw error;
      });

      if (failsAtTextStyles) {
        expect(variableChanges(preview)).toEqual(variableChanges(actual));
      } else {
        expect(preview.changes).toEqual(actual.changes);
        expect(preview.warnings).toEqual(actual.warnings);
      }
    },
  );
});

describe('previewImport, for what only the log shows', () => {
  // Changes that don't change a value designers see, but that Apply writes, so the preview must list them too.
  const previewAndApply = async () => {
    const model = await createTokenModel(config(COLORS));
    const preview = createImportLog();
    await previewImport(
      planImport(model, await readFileState(noPause)),
      preview,
      noPause,
    );
    const actual = createImportLog();
    await importToFigma(model, actual);
    expect(preview.changes).toEqual(actual.changes);
    return preview.changes;
  };

  it('lists a text style bound to its variable again', async () => {
    await runImport(config(COLORS));
    const style = fake.textStyles.find((item) => item.boundVariables?.fontSize);
    if (!style) throw new Error('No text style bound to a font size');
    style.setBoundVariable('fontSize', null);

    expect(await previewAndApply()).toEqual([
      expect.objectContaining({
        action: 'updated',
        kind: 'text-style',
        name: style.name,
        values: expect.arrayContaining([
          {
            field: 'Font size variable',
            from: undefined,
            to: { text: 'font-size/10' },
          },
        ]),
      }),
    ]);
  });

  it('lists no change to a text style when Figma gives its font in another form than the variable', async () => {
    await runImport(config(COLORS));
    // E.g. the font's own name for the family, with the keys in another order.
    for (const style of fake.textStyles) {
      const own = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(style),
        'fontName',
      );
      Object.defineProperty(style, 'fontName', {
        configurable: true,
        get: () => {
          const font = own?.get?.call(style) as FontName;
          return { style: font.style, family: font.family.toUpperCase() };
        },
      });
    }

    expect(await previewAndApply()).toEqual([]);
  });

  it('lists a variable whose code syntax changes', async () => {
    await runImport(config(COLORS));
    const variable = fake.variables.find((item) => item.name === 'font-size/1');
    if (!variable) throw new Error('No font-size/1');
    variable.setVariableCodeSyntax('WEB', 'var(--old)');

    expect(await previewAndApply()).toEqual([
      expect.objectContaining({
        action: 'updated',
        name: 'font-size/1',
        values: [
          expect.objectContaining({
            field: 'Code syntax',
            from: { text: 'var(--old)' },
          }),
        ],
      }),
    ]);
  });
});

describe('planImport', () => {
  it('is blocked by fonts that aren’t in Figma, before anything is written', async () => {
    const model = await createTokenModel(
      config(COLORS, { fontFamily: 'Comic Sans' }),
    );

    expect(planImport(model, await readFileState(noPause)).blockers).toEqual([
      {
        message:
          'Font not available in Figma: Comic Sans. Install or enable the font, or change font-family in the config, then import again.',
      },
    ]);
    await expect(importToFigma(model)).rejects.toThrow(
      'Font not available in Figma: Comic Sans',
    );
    expect(fake.collections).toEqual([]);
  });
});

describe('planVariables', () => {
  it('only marks what is already in the file when the same config is imported again', async () => {
    await runImport(config(COLORS));
    const model = await createTokenModel(config(COLORS));
    const specs = buildCollectionSpecs(
      model,
      getTokenSetLookupOrder(model),
      createImportLog(),
    );

    const plan = planVariables(specs, await readVariables(noPause));

    expect(
      new Set(
        plan.ops.map((op) => op.op).filter((op) => op !== 'mark-variable'),
      ),
    ).toEqual(new Set(['set-managed-modes']));
    expect(plan.unwritten).toEqual(new Set());
  });
});
