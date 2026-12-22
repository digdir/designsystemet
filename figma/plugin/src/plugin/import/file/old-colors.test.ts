import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { describe, expect, it } from 'vitest';
import type { VariableState } from './file-state';
import { oldColorsBlocker } from './old-colors';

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

describe('oldColorsBlocker', () => {
  it('stops a file with the colors from before version 1.17, and says what to do', () => {
    const { message, link } = oldColorsBlocker(file(OLD)) ?? {};

    expect(message).toContain('from before version 1.17');
    // The link is a part of the message, found by its text.
    expect(message?.split(link?.text ?? '')).toHaveLength(2);
    expect(link?.url).toContain('/blog/migrate-simpler-color');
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
  ])('lets %s through', (_, collections) => {
    expect(oldColorsBlocker(file(collections))).toBeNull();
  });
});
