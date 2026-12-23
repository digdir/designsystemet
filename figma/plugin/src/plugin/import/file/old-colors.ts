import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { COLOR_MIGRATION_GUIDE_URL } from '../../../links';
import type { Blocker } from '../../../types';
import type { VariableState } from './file-state';

// Before version 1.17 of the UI kit, its colors were in two collections, Main color and Support color. Main color is
// the one that became Color, and its variables lost the prefix. A file that's done with the change can still have
// Support color, so it isn't checked.
const OLD_COLLECTION = 'Main color';
const OLD_PREFIX = 'color/main/';
// The same variable before and after the change, in every version of the UI kit. It's looked for by its whole name, as
// a team can have a Color collection or `color/main/…` variables of their own.
const NEW_NAME = 'background-default';
const OLD_NAME = `${OLD_PREFIX}${NEW_NAME}`;

function hasVariable(
  { collections, variables }: VariableState,
  name: string,
  inCollections: string[],
): boolean {
  return [...variables.values()].some(
    (variable) =>
      variable.name === name &&
      inCollections.includes(
        collections.get(variable.collectionId)?.name ?? '',
      ),
  );
}

// Also in Color, for when Main color is renamed by hand, but not its variables.
const hasOldColors = (state: VariableState): boolean =>
  hasVariable(state, OLD_NAME, [OLD_COLLECTION, FIGMA_COLLECTION.COLOR]);

const hasNewColors = (state: VariableState): boolean =>
  hasVariable(state, NEW_NAME, [FIGMA_COLLECTION.COLOR]);

/**
 * Why the import can't run, if the file has its colors as they were before version 1.17 of the UI kit: a blocker,
 * checked before anything is written. The import wouldn't find the colors by their new names, and would make new ones
 * that no component uses. A file with both the old and the new colors is let through with a warning; see
 * `oldColorsWarning`.
 */
export function oldColorsBlocker(state: VariableState): Blocker | null {
  if (!hasOldColors(state) || hasNewColors(state)) return null;
  return {
    message:
      'The colors in this file are from before version 1.17 of the UI kit. Follow the migration guide to update them, but for step 3 use Import here instead of Token Studio. Run Migrate after the guide.',
    link: { text: 'migration guide', url: COLOR_MIGRATION_GUIDE_URL },
  };
}

/**
 * For a file with both the old and the new colors, e.g. because the new ones were added before the guide. The old ones
 * get their values through Semantic, Theme and Color scheme, which the import updates. But a color is a mode in Main
 * color, and the import doesn't add modes there.
 */
export function oldColorsWarning(state: VariableState): string | null {
  if (!hasOldColors(state) || !hasNewColors(state)) return null;
  return `This file has both the new colors and the ones from before version 1.17 of the UI kit, named ${OLD_PREFIX}…. Components that use the old ones get new values for the colors they have, but not colors that are new in the config.`;
}
