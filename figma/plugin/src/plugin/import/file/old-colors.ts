import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { COLOR_MIGRATION_GUIDE_URL } from '../../../links';
import type { Blocker } from '../../../types';
import type { VariableState } from './file-state';

// Before version 1.17 of the UI kit, its colors were in two collections, Main color and Support color. Main color is
// the one that became Color, and its variables lost the prefix. A file that's done with the change can still have
// Support color, so it isn't checked.
const OLD_COLLECTION = 'Main color';
const OLD_PREFIX = 'color/main/';
// One of the variables without the prefix, which every file with the new colors has.
const NEW_NAME = 'background-default';

/** The names of the variables in the collections with a name, or null if there's no such collection. */
function variableNames(
  state: VariableState,
  collection: string,
): Set<string> | null {
  const ids = new Set(
    [...state.collections.values()]
      .filter(({ name }) => name === collection)
      .map(({ id }) => id),
  );
  if (ids.size === 0) return null;
  return new Set(
    [...state.variables.values()]
      .filter(({ collectionId }) => ids.has(collectionId))
      .map(({ name }) => name),
  );
}

const hasOldNames = (names: Set<string> | null): boolean =>
  [...(names ?? [])].some((name) => name.startsWith(OLD_PREFIX));

/**
 * Why the import can't run, if the file has its colors as they were before version 1.17 of the UI kit: a blocker,
 * checked before anything is written. The import wouldn't find the colors by their new names, and would make new ones
 * that no component uses. That's also so when Main color is renamed to Color by hand, but not its variables. A file
 * with both the old and the new colors is let through with a warning; see `oldColorsWarning`.
 */
export function oldColorsBlocker(state: VariableState): Blocker | null {
  const color = variableNames(state, FIGMA_COLLECTION.COLOR);
  const isOld = color
    ? hasOldNames(color) && !color.has(NEW_NAME)
    : hasOldNames(variableNames(state, OLD_COLLECTION));
  if (!isOld) return null;

  return {
    message:
      'The colors in this file are from before version 1.17 of the UI kit. Follow the migration guide to update them, but for step 3 use Import here instead of Token Studio. Run Migrate after the guide.',
    link: { text: 'migration guide', url: COLOR_MIGRATION_GUIDE_URL },
  };
}

/** For a file with both the old and the new colors, e.g. because the new ones were added before the guide. */
export function oldColorsWarning(state: VariableState): string | null {
  const color = variableNames(state, FIGMA_COLLECTION.COLOR);
  if (!color || oldColorsBlocker(state)) return null;
  return hasOldNames(color) || hasOldNames(variableNames(state, OLD_COLLECTION))
    ? `This file has both the new colors and the ones from before version 1.17 of the UI kit, named ${OLD_PREFIX}…. The import only updates the new ones, so components that use the old ones keep the colors they have.`
    : null;
}
