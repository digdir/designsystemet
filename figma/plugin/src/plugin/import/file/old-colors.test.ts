import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { describe, expect, it } from 'vitest';
import type { VariableState } from './file-state';
import { oldColorsBlocker, oldColorsWarning } from './old-colors';

/** A file's variables, from the names of the variables in each collection. */
const file = (collections: Record<string, string[]>): VariableState => {
  const state: VariableState = { collections: new Map(), variables: new Map() };
  for (const [name, variables] of Object.entries(collections)) {
    state.collections.set(name, {
      id: name,
      name,
      modes: [{ modeId: `${name}:1`, name: 'accent' }],
      defaultModeId: `${name}:1`,
      managedModeIds: [],
    });
    for (const variable of variables) {
      state.variables.set(`${name}/${variable}`, {
        id: `${name}/${variable}`,
        name: variable,
        collectionId: name,
        resolvedType: 'COLOR',
        scopes: [],
        codeSyntaxWeb: null,
        managed: false,
        valuesByMode: {},
      });
    }
  }
  return state;
};

const OLD = {
  'Main color': ['color/main/background-default', 'color/main/text-default'],
  'Support color': ['color/support/background-default'],
};

const NEW = ['background-default', 'text-default'];

describe('oldColorsBlocker', () => {
  it('stops a file with the colors from before version 1.17, and says what to do', () => {
    const { message, link } = oldColorsBlocker(file(OLD)) ?? {};

    expect(message).toContain('from before version 1.17');
    // The link is a part of the message, found by its text.
    expect(message?.split(link?.text ?? '')).toHaveLength(2);
    expect(link?.url).toContain('/blog/migrate-simpler-color');
  });

  it('stops a file where Main color is renamed by hand, but not its variables', () => {
    expect(
      oldColorsBlocker(file({ [FIGMA_COLLECTION.COLOR]: OLD['Main color'] })),
    ).not.toBeNull();
  });

  // The new colors aren't there, so the import would still make ones that no component uses.
  it.each([
    ['an empty Color collection', []],
    ['a Color collection of the user’s own', ['brand/blue']],
  ])('stops a file with the old colors and %s', (_, own) => {
    const state = file({ ...OLD, [FIGMA_COLLECTION.COLOR]: own });

    expect(oldColorsBlocker(state)).not.toBeNull();
    expect(oldColorsWarning(state)).toBeNull();
  });

  it.each([
    ['an empty file', {}],
    [
      'a file with the new colors',
      { [FIGMA_COLLECTION.COLOR]: ['background-default'] },
    ],
    [
      'a file with the new colors and what’s left of the old ones',
      { [FIGMA_COLLECTION.COLOR]: ['background-default'], ...OLD },
    ],
    // What the helper's Rename variables leaves.
    [
      'a file where the old colors are renamed',
      {
        [FIGMA_COLLECTION.COLOR]: ['background-default'],
        'Support color': OLD['Support color'],
      },
    ],
    ['a Main color collection of the user’s own', { 'Main color': ['blue'] }],
    [
      'a Color collection of the user’s own, with names like the old ones',
      { [FIGMA_COLLECTION.COLOR]: ['color/main/500', 'color/main/600'] },
    ],
  ])('lets %s through', (_, collections) => {
    expect(oldColorsBlocker(file(collections))).toBeNull();
  });
});

describe('oldColorsWarning', () => {
  it.each([
    ['in each their collection', { [FIGMA_COLLECTION.COLOR]: NEW, ...OLD }],
    [
      'in the same collection',
      { [FIGMA_COLLECTION.COLOR]: [...NEW, ...OLD['Main color']] },
    ],
  ])(
    'is given for a file with the old and the new colors %s',
    (_, collections) => {
      expect(oldColorsBlocker(file(collections))).toBeNull();
      expect(oldColorsWarning(file(collections))).toContain('color/main/');
    },
  );

  it.each([
    ['only the old colors, which stop the import', OLD],
    [
      'only the new colors',
      { [FIGMA_COLLECTION.COLOR]: ['background-default'] },
    ],
    [
      'a Main color collection of the user’s own',
      {
        [FIGMA_COLLECTION.COLOR]: ['background-default'],
        'Main color': ['blue'],
      },
    ],
    [
      'the new colors, and the user’s own with names like the old ones',
      { [FIGMA_COLLECTION.COLOR]: [...NEW, 'color/main/500'] },
    ],
  ])('isn’t given for a file with %s', (_, collections) => {
    expect(oldColorsWarning(file(collections))).toBeNull();
  });
});
