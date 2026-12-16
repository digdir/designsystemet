import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import type { ImportValueChange } from '../../../types';
import { describeValue } from '../../engine/describe-value';
import type { Pause } from '../../engine/pause';
import type { VariableEntry, VariableState } from '../file/file-state';
import type { ImportLog } from '../log';

// The log lists the variables designers can pick, with the values they end up with. Most variables the import makes
// only connect modes, e.g. a Color variable points to the theme's color, which points to its Light and Dark values.
// They have no scopes, so they're hidden from Figma's pickers and left out, and aliases are followed to the value.
// Variables are read before and after the import, and compared.
//
// The Color collection has a mode per color, so its variables are logged once per color, e.g.
// `color/accent/background-default`. The Semantic collection's own copies of those colors are left out, so each
// color is listed once.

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
  // The Color collection's modes are the colors. Its variables are logged once per color, and matched by the color's
  // name, so a color moved to put the config's first color first is compared with itself.
  const colorsBefore = colorNames(before);
  const colorsAfter = colorNames(after);
  const colors = new Set([...colorsBefore, ...colorsAfter]);
  const loggedBefore = await loggedVariables(before, include, pause, colors);
  const loggedAfter = await loggedVariables(
    after,
    include,
    pause,
    colors,
    unwritten,
  );
  // The mode lines already logged for colors, so their variables aren't listed again: a deleted color's values went
  // with it, and a new color's values are listed with its mode, e.g. "Created mode accent".
  const colorModes = log.changes.filter(
    (change) =>
      change.kind === 'mode' && change.collection === FIGMA_COLLECTION.COLOR,
  );
  // Colors deleted, or renamed: a renamed color's values are listed with its new name.
  const deletedColors = new Set(
    colorModes
      .filter(
        (change) => change.action === 'deleted' || change.action === 'renamed',
      )
      .map((change) => change.name),
  );
  const newColorModes = new Map(
    colorModes.flatMap((change) =>
      change.action === 'renamed'
        ? [[change.to ?? '', change] as const]
        : change.action === 'created'
          ? [[change.name, change] as const]
          : [],
    ),
  );

  for (const [key, variable] of loggedBefore) {
    if (variable.color && deletedColors.has(variable.color)) continue;
    if (!loggedAfter.has(key)) {
      log.changes.push({
        action: 'deleted',
        kind: 'variable',
        collection: variable.collection,
        name: variable.name,
      });
    }
  }

  // A Color variable's code syntax is one for every color, so a change to it is listed with the first color only.
  const firstColor = [...after.collections.values()].find(
    (collection) => collection.name === FIGMA_COLLECTION.COLOR,
  )?.modes[0]?.name;
  for (const [key, variable] of loggedAfter) {
    const old = loggedBefore.get(key);
    const mode =
      !old && variable.color && !colorsBefore.has(variable.color)
        ? newColorModes.get(variable.color)
        : undefined;
    if (mode) {
      mode.values = [
        ...(mode.values ?? []),
        ...[...variable.values.values()].map(({ label, value }) => ({
          field: `${variable.leaf} · ${label}`,
          to: describeValue(value),
        })),
      ];
      continue;
    }
    const values = old
      ? [
          ...changedValues(before, old.values, after, variable.values),
          ...codeSyntaxChange(old, variable, firstColor),
        ]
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

/** The code syntax that changed, which developers see in Figma's Dev Mode, e.g. `var(--ds-color-text-default)`. */
function codeSyntaxChange(
  from: LoggedVariable,
  to: LoggedVariable,
  firstColor: string | undefined,
): ImportValueChange[] {
  if (from.codeSyntax === to.codeSyntax) return [];
  if (to.color && to.color !== firstColor) return [];
  return [
    {
      field: 'Code syntax',
      from: describeValue(from.codeSyntax),
      to: describeValue(to.codeSyntax),
    },
  ];
}

/** The colors in the file: the Color collection's modes. */
const colorNames = (state: VariableState): Set<string> =>
  new Set(
    [...state.collections.values()]
      .filter((collection) => collection.name === FIGMA_COLLECTION.COLOR)
      .flatMap((collection) => collection.modes.map((mode) => mode.name)),
  );

/**
 * Runs `apply` and logs the variables it changed. They're logged also when it fails, as it may have changed some by
 * then, and the log is shown with the error.
 *
 * @param unwritten Called once `apply` is done or has failed: the values new variables didn't get; see
 *   logVariableChanges.
 * @param read Reads the variables in the file after `apply`.
 */
export async function logVariableChangesOf(
  before: VariableState,
  apply: () => Promise<void>,
  unwritten: () => Set<string>,
  read: (pause: Pause) => Promise<VariableState>,
  log: ImportLog,
  pause: Pause,
): Promise<void> {
  try {
    await apply();
  } catch (error) {
    try {
      // Without a progress detail, as the error is named after the last one.
      const quiet: Pause = () => pause();
      await logVariableChanges(
        before,
        await read(quiet),
        unwritten(),
        log,
        quiet,
      );
    } catch {
      // The import's own error is the one to show.
    }
    throw error;
  }
  const checkStarted = Date.now();
  try {
    await logVariableChanges(
      before,
      await read(pause),
      unwritten(),
      log,
      pause,
    );
  } catch (error) {
    // The variables are written, so the import goes on; only the list of what changed is missing.
    log.warnings.push(
      `Couldn’t list the variables that changed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  log.timings.push(
    `Variable changes: checked in ${Date.now() - checkStarted} ms`,
  );
}

/** A variable as the log names it, with its values. A Color collection variable is logged once per color. */
type LoggedVariable = {
  collection: string;
  name: string;
  values: Map<string, ResolvedValue>;
  /** The code syntax for the web, or null when it has none. */
  codeSyntax: string | null;
  /** For a Color collection variable: the color, and its own name, e.g. `background-default`. */
  color?: string;
  leaf?: string;
};

/** The variables to log, by a key that's the same before and after the import. */
async function loggedVariables(
  state: VariableState,
  include: (variable: VariableEntry) => boolean,
  pause: Pause,
  /** The colors before and after the import, so a Semantic copy of a color is left out of both. */
  colors: Set<string>,
  unwritten: Set<string> = new Set(),
): Promise<Map<string, LoggedVariable>> {
  const isSemanticColor = (collection: string, name: string) =>
    collection === FIGMA_COLLECTION.SEMANTIC &&
    [...colors].some((color) => name.startsWith(`color/${color}/`));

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
        logged.set(`${variable.collectionId}|${mode.name}|${variable.name}`, {
          collection: collection.name,
          name: `color/${mode.name}/${variable.name}`,
          // Keyed without the color's own mode, so a color moved to put the config's first color first, and so
          // given a new mode, matches its values from before.
          values: new Map(
            [
              ...resolvedValues(
                state,
                variable,
                unwritten,
                mode.modeId,
              ).values(),
            ].map((value) => [
              modesKey(
                new Map(
                  [...value.modes].filter(
                    ([collectionId]) => collectionId !== variable.collectionId,
                  ),
                ),
              ),
              value,
            ]),
          ),
          codeSyntax: variable.codeSyntaxWeb,
          color: mode.name,
          leaf: variable.name,
        });
      }
    } else {
      logged.set(`${variable.collectionId}|${variable.name}`, {
        collection: collection.name,
        name: variable.name,
        values: resolvedValues(state, variable, unwritten),
        codeSyntax: variable.codeSyntaxWeb,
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
 * The values that differ as the log shows them. Values in a mode the import created or deleted are left out, as the mode is logged. If the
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
    // Compared as the log shows them, so a difference too small to see, e.g. in a color's last decimals, isn't
    // listed as #FFFFFF -> #FFFFFF. A value of another type is a change, e.g. "4" to 4, though it looks the same.
    if (
      typeof old?.value === typeof current?.value &&
      JSON.stringify(describeValue(old?.value)) ===
        JSON.stringify(describeValue(current?.value))
    ) {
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
