import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma, type FakeFigma } from '../../../test/fake-figma';
import type { Pause } from '../../engine/pause';
import { importToFigma } from '../import-to-figma';
import { createTokenModel } from '../tokens/create-token-model';
import { fileFingerprint, readFileState } from './file-state';

const noPause: Pause = async () => {};

const CONFIG = JSON.stringify({
  themes: { test: { colors: { accent: '#0062BA', neutral: '#24272B' } } },
});

let fake: FakeFigma;

beforeEach(() => {
  fake = createFakeFigma();
  vi.stubGlobal('figma', fake.api);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const runImport = async () => {
  await importToFigma(await createTokenModel(CONFIG));
};

describe('readFileState', () => {
  it('reads what the import made, with its marks', async () => {
    await runImport();

    const state = await readFileState(noPause);

    for (const collection of state.variables.collections.values()) {
      expect(collection.defaultModeId).toBe(collection.modes[0].modeId);
      expect(collection.managedModeIds).toEqual(
        collection.modes.map((mode) => mode.modeId),
      );
    }
    const variables = [...state.variables.variables.values()];
    expect(variables.every((variable) => variable.managed)).toBe(true);
    const theme = [...state.variables.collections.values()].find(
      (collection) => collection.name === FIGMA_COLLECTION.THEME,
    );
    const fontFamily = variables.find(
      (variable) =>
        variable.collectionId === theme?.id && variable.name === 'font-family',
    );
    expect(fontFamily?.resolvedType).toBe('STRING');

    const textStyles = [...state.textStyles.values()];
    expect(textStyles).toHaveLength(22);
    expect(textStyles.every((style) => style.managed)).toBe(true);
    expect(
      textStyles.every((style) => style.bound.fontFamily === fontFamily?.id),
    ).toBe(true);
    expect(textStyles[0].fields.fontName.family).toBe('Inter');

    const effectStyles = [...state.effectStyles.values()];
    expect(effectStyles).toHaveLength(5);
    expect(effectStyles.every((style) => style.managed)).toBe(true);
    expect(effectStyles.every((style) => style.effects.length > 0)).toBe(true);

    expect(state.fonts).toContainEqual({ family: 'Roboto', style: 'Bold' });
  });

  it('reads what was made by hand as not the import’s, and code syntax trimmed', async () => {
    const collection = fake.api.variables.createVariableCollection('Mine');
    const spaced = fake.api.variables.createVariable('a', collection, 'FLOAT');
    spaced.setVariableCodeSyntax('WEB', '  var(--a)  ');
    const none = fake.api.variables.createVariable('b', collection, 'FLOAT');
    fake.api.createTextStyle().name = 'heading';

    const state = await readFileState(noPause);

    expect(state.variables.collections.get(collection.id)).toMatchObject({
      name: 'Mine',
      managedModeIds: [],
    });
    expect(state.variables.variables.get(spaced.id)).toMatchObject({
      managed: false,
      codeSyntaxWeb: 'var(--a)',
    });
    expect(state.variables.variables.get(none.id)?.codeSyntaxWeb).toBeNull();
    expect([...state.textStyles.values()][0]).toMatchObject({
      name: 'heading',
      managed: false,
      bound: {},
    });
  });
});

describe('fileFingerprint', () => {
  it('is the same when nothing changed, and differs when a value changes', async () => {
    await runImport();
    const before = fileFingerprint(await readFileState(noPause));

    expect(fileFingerprint(await readFileState(noPause))).toBe(before);

    const variable = fake.variables.find(
      (item) => item.resolvedType === 'FLOAT',
    );
    const collection = fake.collections.find(
      (item) => item.id === variable?.variableCollectionId,
    );
    variable?.setValueForMode(collection?.defaultModeId ?? '', 123);
    expect(fileFingerprint(await readFileState(noPause))).not.toBe(before);
  });

  it('differs when a mode is renamed or a style is changed', async () => {
    await runImport();
    const before = fileFingerprint(await readFileState(noPause));

    const [collection] = fake.collections;
    collection.renameMode(collection.modes[0].modeId, 'renamed');
    const renamed = fileFingerprint(await readFileState(noPause));
    expect(renamed).not.toBe(before);

    fake.effectStyles[0].effects = [];
    expect(fileFingerprint(await readFileState(noPause))).not.toBe(renamed);
  });

  it('leaves out the fonts Figma has', async () => {
    const state = await readFileState(noPause);
    expect(fileFingerprint({ ...state, fonts: [] })).toBe(
      fileFingerprint(state),
    );
  });
});
