import { describe, expect, it } from 'vitest';
import { colorsCaption } from '../../ui/wizard/migrations/migrations';
import type { CollectionEntry, VariableState } from '../import/file/file-state';
import { colorSchemeModes, plannedVariables } from './planned-variables';

const collection = (
  name: string,
  modes: string[],
  defaultMode = modes[0],
): CollectionEntry => ({
  id: name,
  name,
  modes: modes.map((mode) => ({ modeId: mode, name: mode })),
  defaultModeId: defaultMode,
  managedModeIds: [],
});

describe('the color schemes the swatches are shown in', () => {
  it('are the Color scheme collection’s modes, the default first', () => {
    expect(
      colorSchemeModes([
        collection('Color', ['accent', 'neutral']),
        collection('Color scheme', ['Light', 'Dark', 'Contrast'], 'Dark'),
      ]),
    ).toEqual(['Dark', 'Light', 'Contrast']);
  });

  it('are none when the file has no Color scheme collection', () => {
    expect(colorSchemeModes([collection('Color', ['accent'])])).toEqual([]);
  });

  it('are as the import will leave them, when planned with it', () => {
    const after: VariableState = {
      collections: new Map([
        ['Color scheme', collection('Color scheme', ['Light', 'Dark'])],
      ]),
      variables: new Map(),
    };
    const live = {
      local: new Map(),
      resolve: async () => null,
      color: async () => undefined,
      colorSchemes: [],
    };

    expect(plannedVariables(after, live).colorSchemes).toEqual([
      'Light',
      'Dark',
    ]);
  });
});

describe('colorsCaption', () => {
  it('names the mode the swatches are in, which needn’t be Light', () => {
    expect(colorsCaption(['Dark', 'Light'], false)).toBe(
      'Colors are shown in Dark mode. Both Dark and Light will be updated.',
    );
    expect(colorsCaption(['Light', 'Dark', 'Contrast'], true)).toBe(
      'Colors are shown in Light mode. All of Light, Dark and Contrast were updated.',
    );
    expect(colorsCaption(['Light'], true)).toBe(
      'Colors are shown in Light mode.',
    );
  });

  it('names no mode when it doesn’t know them, e.g. from an older plugin', () => {
    expect(colorsCaption([], false)).toBe(
      'Colors are shown in each collection’s default mode.',
    );
  });
});
