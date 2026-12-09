import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import type { ImportValueChange } from '../../types';
import { describeValue } from './describe-value';
import type { ImportLog } from './log';
import { isManaged } from './ownership';
import type { Pause } from './pause';

// The log lists the variables designers can pick, with the values they end up with. Most variables the import makes
// only connect modes, e.g. a Color variable points to the theme's color, which points to its Light and Dark values.
// They have no scopes, so they're hidden from Figma's pickers and left out, and aliases are followed to the value.
// Variables are read before and after the import, and compared.
//
// The Color collection has a mode per color, so its variables are logged once per color, e.g.
// `color/accent/background-default`. The Semantic collection's own copies of those colors are left out, so each
// color is listed once.

/** The variables in the file, as read before or after the import. */
export type VariableState = {
  collections: Map<string, { name: string; modes: VariableMode[] }>;
  variables: Map<string, VariableEntry>;
};

type VariableMode = { modeId: string; name: string };

type VariableEntry = {
  id: string;
  name: string;
  collectionId: string;
  /** Hidden from Figma's pickers when empty, as the variable only connects modes. */
  scopes: VariableScope[];
  /** Whether the import made it, so the user's own variables aren't logged. */
  managed: boolean;
  valuesByMode: Record<string, VariableValue>;
};

export async function readVariables(pause: Pause): Promise<VariableState> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const variables = await figma.variables.getLocalVariablesAsync();
  const state: VariableState = {
    collections: new Map(
      collections.map((collection) => [
        collection.id,
        {
          name: collection.name,
          modes: collection.modes.map(({ modeId, name }) => ({
            modeId,
            name,
          })),
        },
      ]),
    ),
    variables: new Map(),
  };
  for (const variable of variables) {
    state.variables.set(variable.id, {
      id: variable.id,
      name: variable.name,
      collectionId: variable.variableCollectionId,
      scopes: variable.scopes ?? [],
      managed: isManaged(variable),
      valuesByMode: variable.valuesByMode,
    });
    await pause(checking);
  }
  return state;
}

/**
 * Logs the variables designers can pick that the import created, updated or deleted, with each value that changed
 * (every value for a new one). A variable replaced because its type changed keeps its name, so it's updated.
 *
 * @param unwritten `${variable id}|${mode id}` for values the import left out of new variables, e.g. an alias to
 *   a missing variable. They hold Figma's default, not a value from the config, so they show as none.
 */
export async function logVariableChanges(
  before: VariableState,
  after: VariableState,
  unwritten: Set<string>,
  log: ImportLog,
  pause: Pause,
): Promise<void> {
  // The import marks variables as its own and sets their scopes, so both are read from after the import when the
  // variable is still there. Otherwise a variable it just marked, or just gave scopes, would be logged as created.
  const ours = (variable: VariableEntry) =>
    after.variables.get(variable.id)?.managed ?? variable.managed;
  const visible = (variable: VariableEntry) =>
    (after.variables.get(variable.id)?.scopes ?? variable.scopes).length > 0;
  const include = (variable: VariableEntry) =>
    ours(variable) && visible(variable);
  const loggedBefore = await loggedVariables(before, include, pause);
  const loggedAfter = await loggedVariables(after, include, pause, unwritten);

  for (const [key, variable] of loggedBefore) {
    if (!loggedAfter.has(key)) {
      log.changes.push({
        action: 'deleted',
        kind: 'variable',
        collection: variable.collection,
        name: variable.name,
      });
    }
  }

  for (const [key, variable] of loggedAfter) {
    const old = loggedBefore.get(key);
    const values = old
      ? changedValues(before, old.values, after, variable.values)
      : [...variable.values.values()].map(({ label, value }) => ({
          field: label,
          to: describeValue(value),
        }));
    if (!old || values.length > 0) {
      log.changes.push({
        action: old ? 'updated' : 'created',
        kind: 'variable',
        collection: variable.collection,
        name: variable.name,
        values,
      });
    }
  }
}

/**
 * Runs `sync` and logs the variables it changed. They're logged also when it fails, as it may have changed some by
 * then, and the log is shown with the error.
 *
 * @param read Reads the variables in the file after `sync`.
 */
export async function logVariableChangesOf<
  T extends { unwritten: Set<string> },
>(
  before: VariableState,
  sync: () => Promise<T>,
  read: (pause: Pause) => Promise<VariableState>,
  log: ImportLog,
  pause: Pause,
): Promise<T> {
  let result: T;
  try {
    result = await sync();
  } catch (error) {
    try {
      // Without a progress detail, as the error is named after the last one. Which values the sync left out
      // isn't known, so a new variable it didn't finish shows Figma's default.
      const quiet: Pause = () => pause();
      await logVariableChanges(
        before,
        await read(quiet),
        new Set(),
        log,
        quiet,
      );
    } catch {
      // The sync's own error is the one to show.
    }
    throw error;
  }
  const checkStarted = Date.now();
  await logVariableChanges(
    before,
    await read(pause),
    result.unwritten,
    log,
    pause,
  );
  log.timings.push(
    `Variable changes: checked in ${Date.now() - checkStarted} ms`,
  );
  return result;
}

/** A variable as the log names it, with its values. A Color collection variable is logged once per color. */
type LoggedVariable = {
  collection: string;
  name: string;
  values: Map<string, ResolvedValue>;
};

/** The variables to log, by a key that's the same before and after the import. */
async function loggedVariables(
  state: VariableState,
  include: (variable: VariableEntry) => boolean,
  pause: Pause,
  unwritten: Set<string> = new Set(),
): Promise<Map<string, LoggedVariable>> {
  const colors = [...state.collections.values()]
    .filter((collection) => collection.name === FIGMA_COLLECTION.COLOR)
    .flatMap((collection) => collection.modes.map((mode) => mode.name));
  const isSemanticColor = (collection: string, name: string) =>
    collection === FIGMA_COLLECTION.SEMANTIC &&
    colors.some((color) => name.startsWith(`color/${color}/`));

  const logged = new Map<string, LoggedVariable>();
  for (const variable of state.variables.values()) {
    const collection = state.collections.get(variable.collectionId);
    if (
      !collection ||
      !include(variable) ||
      isSemanticColor(collection.name, variable.name)
    ) {
      continue;
    }
    if (collection.name === FIGMA_COLLECTION.COLOR) {
      for (const mode of collection.modes) {
        logged.set(`${variable.collectionId}|${mode.modeId}|${variable.name}`, {
          collection: collection.name,
          name: `color/${mode.name}/${variable.name}`,
          values: resolvedValues(state, variable, unwritten, mode.modeId),
        });
      }
    } else {
      logged.set(`${variable.collectionId}|${variable.name}`, {
        collection: collection.name,
        name: variable.name,
        values: resolvedValues(state, variable, unwritten),
      });
    }
    await pause(checking);
  }
  return logged;
}

const checking = () => 'Checking what changed';

/** A variable's value in one combination of modes, e.g. accent and Light. */
type ResolvedValue = {
  /** The mode in each collection the aliases went through, by collection ID. */
  modes: Map<string, string>;
  /** E.g. "accent · Light", as the log names the value. */
  label: string;
  value: VariableValue | undefined;
};

/**
 * A variable's values with every alias followed, keyed by their modes. An alias into another collection has a value
 * in each of its modes, so a Color variable has one per color, theme and color scheme. A mode is named in the label
 * when its collection has more than one, e.g. "accent · Light".
 *
 * @param ownModeId Only the values in this mode of the variable's own collection, which then isn't named, e.g. "Light"
 *   for the accent color's values.
 */
export function resolvedValues(
  state: VariableState,
  variable: VariableEntry,
  unwritten: Set<string> = new Set(),
  ownModeId?: string,
): Map<string, ResolvedValue> {
  const values = new Map<string, ResolvedValue>();

  // `modes` has the mode for each collection the aliases have gone through so far, in order.
  const follow = (
    current: VariableEntry,
    modes: Map<string, string>,
    seen: Set<string>,
  ): void => {
    const collection = state.collections.get(current.collectionId);
    const chosen = modes.get(current.collectionId);
    const modeIds = chosen
      ? [chosen]
      : (collection?.modes.map((mode) => mode.modeId) ?? []);

    for (const modeId of modeIds) {
      const inModes = chosen
        ? modes
        : new Map(modes).set(current.collectionId, modeId);
      const value = unwritten.has(`${current.id}|${modeId}`)
        ? undefined
        : current.valuesByMode[modeId];
      const target = isAlias(value) ? state.variables.get(value.id) : undefined;
      // An alias to a variable that's missing, or back to one already on the way, has no value.
      if (target && !seen.has(target.id)) {
        follow(target, inModes, new Set(seen).add(target.id));
      } else {
        values.set(modesKey(inModes), {
          modes: inModes,
          label: modesLabel(state, inModes, ownModeId && variable.collectionId),
          value: isAlias(value) ? undefined : value,
        });
      }
    }
  };

  const start = new Map<string, string>();
  if (ownModeId) start.set(variable.collectionId, ownModeId);
  follow(variable, start, new Set([variable.id]));
  return values;
}

/**
 * The values that differ. Values in a mode the import created or deleted are left out, as the mode is logged. If the
 * aliases now go through other collections, the modes differ, so values are compared by label, e.g. "Light" with
 * "Light".
 */
function changedValues(
  before: VariableState,
  from: Map<string, ResolvedValue>,
  after: VariableState,
  to: Map<string, ResolvedValue>,
): ImportValueChange[] {
  const rewired =
    [...to].some(
      ([key, { modes }]) => !from.has(key) && hasModes(before, modes),
    ) ||
    [...from].some(
      ([key, { modes }]) => !to.has(key) && hasModes(after, modes),
    );
  if (rewired) {
    from = byLabel(from);
    to = byLabel(to);
  }
  const changes: ImportValueChange[] = [];
  for (const key of new Set([...to.keys(), ...from.keys()])) {
    const old = from.get(key);
    const current = to.get(key);
    if (!rewired) {
      if (!old && current && !hasModes(before, current.modes)) continue;
      if (!current && old && !hasModes(after, old.modes)) continue;
    }
    if (JSON.stringify(old?.value) === JSON.stringify(current?.value)) {
      continue;
    }
    changes.push({
      field: (current ?? old)?.label ?? '',
      from: describeValue(old?.value),
      to: describeValue(current?.value),
    });
  }
  return changes;
}

const byLabel = (
  values: Map<string, ResolvedValue>,
): Map<string, ResolvedValue> =>
  new Map([...values.values()].map((value) => [value.label, value]));

// The same modes give the same key in any order. Figma's IDs have colons, so they're joined as JSON.
const modesKey = (modes: Map<string, string>): string =>
  JSON.stringify([...modes].sort(([a], [b]) => a.localeCompare(b)));

const hasModes = (state: VariableState, modes: Map<string, string>): boolean =>
  [...modes].every(
    ([collectionId, modeId]) =>
      state.collections
        .get(collectionId)
        ?.modes.some((mode) => mode.modeId === modeId) ?? false,
  );

/**
 * E.g. "accent · Light". A collection with one mode, e.g. a single theme, isn't named, nor is `skip`. "Value" when
 * none are.
 */
function modesLabel(
  state: VariableState,
  modes: Map<string, string>,
  skip?: string,
): string {
  const names = [...modes].flatMap(([collectionId, modeId]) => {
    const collection = state.collections.get(collectionId);
    if (!collection || collection.modes.length < 2 || collectionId === skip)
      return [];
    return collection.modes
      .filter((mode) => mode.modeId === modeId)
      .map((mode) => mode.name);
  });
  return names.length > 0 ? names.join(' · ') : 'Value';
}

const isAlias = (value: unknown): value is VariableAlias =>
  typeof value === 'object' &&
  value !== null &&
  (value as VariableAlias).type === 'VARIABLE_ALIAS';
