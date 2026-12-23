// The questions an import asks, and what it does with the answers. The defaults keep what the user made, and remove
// and add modes rather than rename them.

import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma, type FakeFigma } from '../../test/fake-figma';
import type { Pause } from '../engine/pause';
import type { Decisions } from '../engine/questions';
import { readFileState } from './file/file-state';
import { planImport, previewImport } from './import-plan';
import { applyImport, importToFigma } from './import-to-figma';
import { createImportLog } from './log';
import { createTokenModel } from './tokens/create-token-model';

const noPause: Pause = async () => {};
const noStep = async () => {};

const config = (colors: Record<string, string>) =>
  JSON.stringify({ themes: { test: { colors } } });
const COLORS = { accent: '#0062BA', neutral: '#24272B' };

let fake: FakeFigma;
beforeEach(() => {
  fake = createFakeFigma();
  vi.stubGlobal('figma', fake.api);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const collectionNamed = (name: string) => {
  const collection = fake.collections.find((item) => item.name === name);
  if (!collection) throw new Error(`No collection ${name}`);
  return collection;
};

/** Plans with the answers, checks the preview matches what applying does, and returns the plan and the log. */
async function importWith(configText: string, decisions: Decisions = {}) {
  const model = await createTokenModel(configText);
  const plan = planImport(model, await readFileState(noPause), decisions);
  const preview = createImportLog();
  await previewImport(plan, preview, noPause);
  const log = createImportLog();
  await applyImport(plan, log, noStep, noPause);
  expect(preview.changes).toEqual(log.changes);
  expect(preview.warnings).toEqual(log.warnings);
  return { plan, log };
}

/** The user's own mode, variable and styles, in a file the import made. */
async function addOwnThings() {
  await importToFigma(await createTokenModel(config(COLORS)));
  // A mode the user made, in a collection other than Color, whose modes all come from the config.
  const modeId = collectionNamed(FIGMA_COLLECTION.SIZE).addMode('mine');
  const color = collectionNamed(FIGMA_COLLECTION.COLOR);
  const variable = fake.api.variables.createVariable('my/own', color, 'COLOR');
  const textStyle = fake.api.createTextStyle();
  textStyle.name = 'typography/mine';
  const effectStyle = fake.api.createEffectStyle();
  effectStyle.name = 'shadow/mine';
  return { modeId, variable, textStyle, effectStyle };
}

describe('import questions', () => {
  it('asks about what the user made that isn’t in the config, and keeps it by default', async () => {
    const { modeId, variable, textStyle, effectStyle } = await addOwnThings();

    const { plan } = await importWith(config(COLORS));

    expect(plan.questions.map(({ id }) => id)).toEqual([
      `extra-mode:Size:${modeId}`,
      'extra-variables:Color',
      'extra-text-styles',
      'extra-effect-styles',
    ]);
    expect(
      collectionNamed(FIGMA_COLLECTION.SIZE).modes.map((m) => m.name),
    ).toContain('mine');
    expect(variable.removed).toBe(false);
    expect(textStyle.removed).toBe(false);
    expect(effectStyle.removed).toBe(false);
  });

  it('removes what the user chooses to remove', async () => {
    const { modeId, variable, textStyle, effectStyle } = await addOwnThings();

    const { log } = await importWith(config(COLORS), {
      [`extra-mode:Size:${modeId}`]: ['remove'],
      'extra-variables:Color': ['my'],
      'extra-text-styles': ['typography'],
      'extra-effect-styles': ['shadow'],
    });

    expect(
      collectionNamed(FIGMA_COLLECTION.SIZE).modes.map((m) => m.name),
    ).not.toContain('mine');
    expect(variable.removed).toBe(true);
    expect(textStyle.removed).toBe(true);
    expect(effectStyle.removed).toBe(true);
    expect(log.warnings).toEqual([]);
  });

  it('asks about the user’s own variables by group, and removes the whole group', async () => {
    await importToFigma(await createTokenModel(config(COLORS)));
    const color = collectionNamed(FIGMA_COLLECTION.COLOR);
    const scale = ['1', '2', '3'].map((step) =>
      fake.api.variables.createVariable(
        `color/fjordgronn/${step}`,
        color,
        'COLOR',
      ),
    );
    const single = fake.api.variables.createVariable('mine', color, 'COLOR');

    const { plan } = await importWith(config(COLORS));
    const question = plan.questions.find(
      ({ id }) => id === 'extra-variables:Color',
    );
    expect(question?.options).toEqual([
      { value: 'color/fjordgronn', label: 'color/fjordgronn (3 variables)' },
      { value: 'mine', label: 'mine' },
    ]);

    await importWith(config(COLORS), {
      'extra-variables:Color': ['color/fjordgronn'],
    });
    expect(scale.map((variable) => variable.removed)).toEqual([
      true,
      true,
      true,
    ]);
    expect(single.removed).toBe(false);
  });

  it('removes a second mode renamed to the same name, and says so', async () => {
    const themes = (...names: string[]) =>
      JSON.stringify({
        themes: Object.fromEntries(
          names.map((name) => [name, { colors: COLORS }]),
        ),
      });
    await importToFigma(await createTokenModel(themes('one', 'two', 'keep')));
    const theme = collectionNamed(FIGMA_COLLECTION.THEME);
    const [one, two] = theme.modes;

    const { log } = await importWith(themes('new', 'keep'), {
      [`mode-renamed:Theme:${one.modeId}`]: ['to:new'],
      [`mode-renamed:Theme:${two.modeId}`]: ['to:new'],
    });

    expect(theme.modes.map((mode) => mode.name)).toEqual(['new', 'keep']);
    expect(theme.modes[0].modeId).toBe(one.modeId);
    expect(log.warnings).toContain(
      '“two” in Theme is removed, as “new” is the new name of another mode.',
    );
  });

  it('renames a mode the user says was renamed, so it keeps its place and its ID', async () => {
    const themes = (...names: string[]) =>
      JSON.stringify({
        themes: Object.fromEntries(
          names.map((name) => [name, { colors: COLORS }]),
        ),
      });
    await importToFigma(await createTokenModel(themes('one', 'two')));
    const theme = collectionNamed(FIGMA_COLLECTION.THEME);
    const two = theme.modes[1];
    const next = themes('one', 'three');

    const asked = planImport(
      await createTokenModel(next),
      await readFileState(noPause),
    ).questions.find(({ id }) => id === `mode-renamed:Theme:${two.modeId}`);
    expect(asked?.options.map(({ value }) => value)).toEqual([
      'skip',
      'to:three',
    ]);

    const { log } = await importWith(next, {
      [`mode-renamed:Theme:${two.modeId}`]: ['to:three'],
    });

    expect(theme.modes[1]).toEqual({ modeId: two.modeId, name: 'three' });
    expect(log.changes).toContainEqual(
      expect.objectContaining({
        action: 'renamed',
        kind: 'mode',
        collection: 'Theme',
        name: 'two',
        to: 'three',
      }),
    );
  });

  it('logs a theme replaced by another as deleted and created, though the mode is renamed to keep one', async () => {
    const theme = (name: string) =>
      JSON.stringify({ themes: { [name]: { colors: COLORS } } });
    await importToFigma(await createTokenModel(theme('digdir')));
    const modeId = collectionNamed(FIGMA_COLLECTION.THEME).modes[0].modeId;

    const { plan, log } = await importWith(theme('balder'));

    expect(plan.questions).toEqual([]);
    expect(collectionNamed(FIGMA_COLLECTION.THEME).modes).toEqual([
      { modeId, name: 'balder' },
    ]);
    expect(
      log.changes
        .filter(
          (change) => change.kind === 'mode' && change.collection === 'Theme',
        )
        .map(({ action, name }) => `${action} ${name}`),
    ).toEqual(['deleted digdir', 'created balder']);
  });

  it('doesn’t ask about colors, as they come from the config: the first is renamed, the others removed', async () => {
    await importToFigma(
      await createTokenModel(
        config({ accent: '#0062BA', brand1: '#0D7A5F', neutral: '#24272B' }),
      ),
    );
    const color = collectionNamed(FIGMA_COLLECTION.COLOR);
    const accent = color.modes[0];
    const next = config({
      primary: '#0062BA',
      secondary: '#0D7A5F',
      neutral: '#24272B',
    });

    const { plan, log } = await importWith(next);

    expect(plan.questions).toEqual([]);
    // A new color is only its mode: its variables are the same in every color.
    expect(
      log.changes.filter(
        (change) =>
          change.name === 'secondary' || change.name.includes('/secondary/'),
      ),
    ).toEqual([
      {
        action: 'created',
        kind: 'mode',
        collection: FIGMA_COLLECTION.COLOR,
        name: 'secondary',
      },
    ]);
    expect(color.modes[0]).toEqual({ modeId: accent.modeId, name: 'primary' });
    expect(color.modes.map(({ name }) => name)).not.toContain('brand1');
    // The rename only keeps the first color first, so it's logged as the colors are to the user.
    const colorModes = log.changes.filter(
      (change) => change.kind === 'mode' && change.collection === 'Color',
    );
    expect(colorModes.map(({ action, name }) => `${action} ${name}`)).toEqual(
      expect.arrayContaining(['deleted accent', 'created primary']),
    );
    expect(colorModes.some(({ action }) => action === 'renamed')).toBe(false);
  });

  it('replaces a variable made by hand with another type when the user says so', async () => {
    await importToFigma(await createTokenModel(config(COLORS)));
    const size = collectionNamed(FIGMA_COLLECTION.SIZE);
    fake.variables
      .find(
        (item) =>
          item.variableCollectionId === size.id && item.name === 'font-size/1',
      )
      ?.remove();
    const mine = fake.api.variables.createVariable(
      'font-size/1',
      size,
      'STRING',
    );

    const { log } = await importWith(config(COLORS), {
      'type-conflict:Size:font-size/1': ['replace'],
    });

    expect(mine.removed).toBe(true);
    expect(
      fake.variables.find(
        (item) =>
          item.variableCollectionId === size.id && item.name === 'font-size/1',
      )?.resolvedType,
    ).toBe('FLOAT');
    expect(log.warnings).toEqual([]);
  });
});
