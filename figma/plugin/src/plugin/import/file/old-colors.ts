import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { COLOR_MIGRATION_GUIDE_URL } from '../../../links';
import type { Blocker } from '../../../types';
import type { VariableState } from './file-state';

// Before version 1.17 of the UI kit, its colors were in two collections, Main color and Support color. Main color is
// the one that became Color. A file that's done with the change can still have Support color, so it isn't checked.
const OLD_COLLECTION = 'Main color';
const OLD_PREFIX = 'color/main/';

/**
 * Why the import can't run, if the file has its colors as they were before version 1.17 of the UI kit: a blocker,
 * checked before anything is written. The import wouldn't find Color, and would make one that no component uses. A file
 * that has both is let through, as the import updates the Color that's there.
 */
export function oldColorsBlocker(state: VariableState): Blocker | null {
  const collections = [...state.collections.values()];
  if (collections.some(({ name }) => name === FIGMA_COLLECTION.COLOR)) {
    return null;
  }
  const old = new Set(
    collections
      .filter(({ name }) => name === OLD_COLLECTION)
      .map(({ id }) => id),
  );
  const hasOldColors = [...state.variables.values()].some(
    ({ collectionId, name }) =>
      old.has(collectionId) && name.startsWith(OLD_PREFIX),
  );
  if (!hasOldColors) return null;

  return {
    message:
      'The colors in this file are from before version 1.17 of the UI kit. Follow the migration guide to update them, but for step 3 import your config here instead of using Token Studio.',
    link: { text: 'migration guide', url: COLOR_MIGRATION_GUIDE_URL },
  };
}
