// The variables a UI kit update plans with when it runs together with an import: the variables as the import will
// leave them, so an update can bind layers to variables the import only adds, e.g. `border-muted`. Variables that
// aren't the file's own, e.g. from a library, come from Figma as usual.

import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { describeValue } from '../engine/describe-value';
import type { VariableState } from '../import/file/file-state';
import { valueInDefaultModes } from '../import/variables/variable-ops';
import { refName } from './describe';
import type { VariableRef } from './types';

/** What a UI kit update needs to know about variables to plan. */
export type VariableSource = {
  /** The file's own variables' IDs, by `refName`. A variable the import will add has a planned ID, `new:N`. */
  local: Map<string, string>;
  /** What a variable is called, by ID, also from a library. Null if it can't be found. */
  resolve: (id: string) => Promise<VariableRef | null>;
  /** A variable's color as CSS, for a swatch, in each collection's default mode. */
  color: (id: string) => Promise<string | undefined>;
  /** The Color scheme collection's modes, the default first, e.g. Light, Dark. Empty if there's no such collection. */
  colorSchemes: string[];
};

/** The Color scheme collection's mode names, the default first, so a swatch's caption can name the mode it's in. */
export function colorSchemeModes(
  collections: Iterable<{
    name: string;
    modes: Array<{ modeId: string; name: string }>;
    defaultModeId: string;
  }>,
): string[] {
  for (const { name, modes, defaultModeId } of collections) {
    if (name !== FIGMA_COLLECTION.COLOR_SCHEME) continue;
    return [
      ...modes.filter((mode) => mode.modeId === defaultModeId),
      ...modes.filter((mode) => mode.modeId !== defaultModeId),
    ].map((mode) => mode.name);
  }
  return [];
}

export function plannedVariables(
  after: VariableState,
  live: VariableSource,
): VariableSource {
  const refOf = (id: string): VariableRef | null => {
    const variable = after.variables.get(id);
    const collection =
      variable && after.collections.get(variable.collectionId)?.name;
    return variable && collection ? { collection, name: variable.name } : null;
  };
  const local = new Map<string, string>();
  for (const variable of after.variables.values()) {
    const ref = refOf(variable.id);
    if (ref) local.set(refName(ref), variable.id);
  }
  return {
    local,
    resolve: async (id) =>
      after.variables.has(id) ? refOf(id) : live.resolve(id),
    color: async (id) =>
      after.variables.has(id)
        ? describeValue(valueInDefaultModes(after, id))?.color
        : live.color(id),
    // As the import will leave them, e.g. a file without the collection gets it.
    colorSchemes: colorSchemeModes(after.collections.values()),
  };
}
