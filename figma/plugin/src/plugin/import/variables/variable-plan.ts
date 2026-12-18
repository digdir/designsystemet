// Plans what an import does to the variables, from the file as read (file-state.ts) and the collections the config
// gives (collection-specs.ts), without changing anything. Each op is applied to a copy of the file's variables as it's
// planned, so `after` is the file as the import will leave it, and the preview can be the import's log.

import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import type { Pause } from '../../engine/pause';
import {
  answerTo,
  type Decisions,
  type Question,
  SKIP,
} from '../../engine/questions';
import { createRefs, isPlanned } from '../../engine/refs';
import type { VariableState } from '../file/file-state';
import {
  byGroup,
  groupOptions,
  idsInGroups,
  keptNote,
  planModes,
  splitLeftovers,
} from '../file/ownership';
import type { ImportLog } from '../log';
import type { CollectionSpec } from '../tokens/collection-specs';
import { sameValue } from '../tokens/utils';
import { logVariableChanges } from './variable-changes';
import {
  changesOf,
  cloneVariableState,
  isAlias,
  scopesDiffer,
  simulateVariableOp,
  type VariableOp,
} from './variable-ops';

export type VariablePlan = {
  ops: VariableOp[];
  /** The index of the first op on variables. The ones before it are on collections and modes. */
  variablesStart: number;
  /** The variables as the import will leave them. */
  after: VariableState;
  warnings: string[];
  /** What the user made that's kept, though it isn't in the config; see `keptNote`. */
  kept: string[];
  /** The ID of each variable the import manages, by `${collection}::${name}`. Planned IDs for new ones. */
  lookup: Map<string, string>;
  /**
   * `${variable id}|${mode id}` for the values new variables don't get from the config, e.g. an alias to a missing
   * variable or a mode the user made. They keep Figma's default, so the log shows no value.
   */
  unwritten: Set<string>;
  /** Values already in the file, so not written. */
  unchangedValues: number;
  /** What the user can decide, e.g. whether to remove modes that aren't in the config. Defaults keep things. */
  questions: Question[];
  /**
   * Modes removed and added again to put the config's first mode first, as Figma can't move a mode. Layers set to the
   * old mode should be set to the new one.
   */
  moved: MovedMode[];
};

export type MovedMode = {
  collectionId: string;
  /** The mode's ID before. */
  from: string;
  /** The planned ID of the mode added in its place. */
  to: string;
};

/**
 * Collections whose first mode must be the config's first, as it's the default, as in the CSS. Their modes all come
 * from the config, so the import treats every mode in them as its own.
 */
const ORDERED_COLLECTIONS: string[] = [FIGMA_COLLECTION.COLOR];

export function planVariables(
  specs: CollectionSpec[],
  before: VariableState,
  /** Gives out IDs for what the plan creates; shared with the other parts of an import's plan. */
  newId: () => string = createRefs(),
  /** Answers to the plan's questions; see `VariablePlan.questions`. */
  decisions: Decisions = {},
): VariablePlan {
  const state = cloneVariableState(before);
  const ops: VariableOp[] = [];
  const warnings: string[] = [];
  const keptNotes: string[] = [];
  const questions: Question[] = [];
  const moved: MovedMode[] = [];
  const ask = (question: Question): string[] => {
    questions.push(question);
    return answerTo(question, decisions);
  };
  const emit = (op: VariableOp): void => {
    simulateVariableOp(state, op);
    ops.push(op);
  };

  // A name used twice is the last collection with it.
  const collectionByName = new Map(
    [...state.collections.values()].map((collection) => [
      collection.name,
      collection.id,
    ]),
  );
  const collectionIds = new Map<string, string>();
  for (const spec of specs) {
    let id = collectionByName.get(spec.name);
    if (!id) {
      id = newId();
      emit({
        op: 'create-collection',
        collection: id,
        mode: newId(),
        name: spec.name,
        change: {
          action: 'created',
          kind: 'collection',
          collection: spec.name,
          name: spec.name,
        },
      });
    }
    planCollectionModes(state, id, spec.modeNames, {
      emit,
      warnings,
      kept: keptNotes,
      newId,
      ask,
      moved: ORDERED_COLLECTIONS.includes(spec.name) ? moved : undefined,
    });
    collectionIds.set(spec.name, id);
  }
  const variablesStart = ops.length;

  // A value is only left out when the file already has it. A new variable, or a new mode, gets every value, so a
  // mistake in how the plan thinks Figma fills them in can't leave a value out of the file.
  let unchangedValues = 0;
  const created = new Set<string>();
  const written = new Set<string>();
  const inFile = (variable: string, mode: string, value: VariableValue) =>
    !created.has(variable) &&
    before.variables.get(variable)?.valuesByMode[mode] !== undefined &&
    sameValue(before.variables.get(variable)?.valuesByMode[mode], value);
  const setValue = (variable: string, mode: string, value: VariableValue) => {
    if (inFile(variable, mode, value)) {
      unchangedValues++;
      return;
    }
    emit({ op: 'set-value', variable, mode, value });
    written.add(`${variable}|${mode}`);
  };

  const lookup = new Map<string, string>();
  const modeIds = (collectionId: string) =>
    new Map(
      (state.collections.get(collectionId)?.modes ?? []).map((mode) => [
        mode.name,
        mode.modeId,
      ]),
    );

  for (const spec of specs) {
    const collectionId = collectionIds.get(spec.name) ?? '';
    const existing = [...state.variables.values()].filter(
      (variable) => variable.collectionId === collectionId,
    );
    const variableByName = new Map(
      existing.map((variable) => [variable.name, variable]),
    );

    // Only variables the import created are deleted; see ownership.ts.
    const leftovers = splitLeftovers(existing, new Set(spec.variables.keys()), {
      name: (variable) => variable.name,
      managed: (variable) => variable.managed,
    });
    // The user's own are kept, unless they choose to remove them, by group.
    const groups = byGroup(leftovers.keep);
    const chosen = idsInGroups(
      groups,
      groups.size > 0
        ? ask({
            id: `extra-variables:${spec.name}`,
            kind: 'extra-variables',
            title: `Variables in ${spec.name} that aren’t in the config, and weren’t made by this plugin, by group. Remove any?`,
            options: groupOptions(groups, 'variables'),
            multiple: true,
            default: [],
          })
        : [],
    );
    for (const variable of leftovers.remove) {
      emit({ op: 'remove-variable', variable: variable.id });
    }
    for (const variable of leftovers.keep) {
      if (chosen.has(variable.id)) {
        emit({ op: 'remove-variable', variable: variable.id });
      }
    }
    const kept = leftovers.keep.filter((variable) => !chosen.has(variable.id));
    if (kept.length > 0) {
      keptNotes.push(
        keptNote(
          { one: 'variable', many: 'variables' },
          kept.map((variable) => variable.name),
          spec.name,
        ),
      );
    }

    const modeIdByName = modeIds(collectionId);
    for (const desired of spec.variables.values()) {
      let variable = variableByName.get(desired.name);
      if (variable && variable.resolvedType !== desired.type) {
        // A variable made by hand is only replaced if the user says so. By default the config's is left out.
        const [answer] = variable.managed
          ? ['replace']
          : ask({
              id: `type-conflict:${spec.name}:${desired.name}`,
              kind: 'type-conflict',
              title: `Your variable ${spec.name}/${desired.name} is a ${variable.resolvedType}, and the config’s is a ${desired.type}.`,
              options: [
                {
                  value: SKIP,
                  label: 'Keep yours, and leave the config’s out',
                },
                {
                  value: 'replace',
                  label: 'Replace yours. Layers using it lose the link.',
                },
              ],
              multiple: false,
              default: [SKIP],
            });
        if (answer !== 'replace') {
          warnings.push(
            `Skipped variable ${spec.name}/${desired.name} because a variable with that name, made by hand, is a ${variable.resolvedType} and not a ${desired.type}`,
          );
          continue;
        }
        emit({ op: 'remove-variable', variable: variable.id });
        variable = undefined;
      }

      let id: string;
      if (variable) {
        // One with a name from the config, e.g. from an import before marking existed, becomes the import's, as it's
        // updated from the config.
        id = variable.id;
        emit({ op: 'mark-variable', variable: id });
      } else {
        id = newId();
        emit({
          op: 'create-variable',
          variable: id,
          collection: collectionId,
          name: desired.name,
          type: desired.type,
        });
        created.add(id);
      }

      const current = state.variables.get(id);
      const label = `${spec.name}/${desired.name}`;
      if (current && current.codeSyntaxWeb !== desired.codeSyntax) {
        emit({
          op: 'set-code-syntax',
          variable: id,
          web: desired.codeSyntax,
          label,
        });
      }
      if (current && scopesDiffer(current, desired.scopes)) {
        emit({ op: 'set-scopes', variable: id, scopes: desired.scopes, label });
      }

      // Aliases wait until every variable exists, as an alias's target may not be created yet.
      for (const [modeName, value] of desired.valuesByMode) {
        const modeId = modeIdByName.get(modeName);
        if (value.kind === 'raw' && modeId) {
          setValue(id, modeId, value.value);
        }
      }

      lookup.set(`${spec.name}::${desired.name}`, id);
    }
  }

  for (const spec of specs) {
    const modeIdByName = modeIds(collectionIds.get(spec.name) ?? '');
    for (const desired of spec.variables.values()) {
      const id = lookup.get(`${spec.name}::${desired.name}`);
      if (!id) continue;

      for (const [modeName, value] of desired.valuesByMode) {
        const modeId = modeIdByName.get(modeName);
        if (value.kind !== 'alias' || !modeId) continue;

        const target = lookup.get(`${value.collection}::${value.name}`);
        if (!target) {
          warnings.push(
            `Missing alias target ${value.collection}/${value.name} for ${spec.name}/${desired.name}`,
          );
          continue;
        }
        setValue(id, modeId, { type: 'VARIABLE_ALIAS', id: target });
      }
    }
  }

  // A moved mode is added again, so Figma gives it the default mode's values. The config's variables got theirs above;
  // the user's own, kept ones get the values they had in the mode before.
  const managedIds = new Set(lookup.values());
  for (const { collectionId, from, to } of moved) {
    for (const variable of state.variables.values()) {
      if (variable.collectionId !== collectionId || managedIds.has(variable.id))
        continue;
      const value = before.variables.get(variable.id)?.valuesByMode[from];
      if (value === undefined || sameValue(variable.valuesByMode[to], value))
        continue;
      // An alias to a variable the import removes, or one from a library, can't be written again.
      if (isAlias(value) && !state.variables.has(value.id)) {
        const modeName = state.collections
          .get(collectionId)
          ?.modes.find((mode) => mode.modeId === to)?.name;
        warnings.push(
          `Your variable ${state.collections.get(collectionId)?.name}/${variable.name} has the default mode’s value in “${modeName}”, as the variable it pointed to there can’t be linked again.`,
        );
        continue;
      }
      emit({ op: 'set-value', variable: variable.id, mode: to, value });
    }
  }

  // Every mode of a new variable that got no value, including modes the user made.
  const unwritten = new Set<string>();
  for (const id of created) {
    const variable = state.variables.get(id);
    const modes = state.collections.get(variable?.collectionId ?? '')?.modes;
    for (const mode of modes ?? []) {
      if (!written.has(`${id}|${mode.modeId}`)) {
        unwritten.add(`${id}|${mode.modeId}`);
      }
    }
  }

  return {
    ops,
    variablesStart,
    after: state,
    warnings,
    kept: keptNotes,
    lookup,
    unwritten,
    unchangedValues,
    questions,
    moved,
  };
}

/**
 * The ops that make a collection's modes match the config. Only modes the import created are renamed or deleted; see
 * planModes in ownership.ts.
 */
function planCollectionModes(
  state: VariableState,
  collectionId: string,
  desired: string[],
  {
    emit,
    warnings,
    kept,
    newId,
    ask,
    moved,
  }: {
    emit: (op: VariableOp) => void;
    warnings: string[];
    kept: string[];
    newId: () => string;
    ask: (question: Question) => string[];
    /** For a collection whose first mode must be the config's first: where to list the modes moved. */
    moved?: MovedMode[];
  },
): void {
  const collection = state.collections.get(collectionId);
  if (!collection) return;
  const name = collection.name;
  // In an ordered collection, i.e. Color, the modes are the colors, and the colors always come from the config. So
  // every mode there counts as the import's, also the UI kit's own and ones made by hand: one not in the config is
  // renamed or removed. Elsewhere only modes the import made are; see ownership.ts.
  const ownModes = new Set(
    moved
      ? collection.modes.map((mode) => mode.modeId)
      : collection.managedModeIds,
  );
  const plan = planModes(
    collection.modes.map((mode) => ({ ...mode })),
    desired,
    ownModes,
  );
  const managed = [...plan.managed];
  const remove = [...plan.remove];
  const add = [...plan.add];

  // Was a mode the import made renamed? Asked for each mode the config drops while it adds others. A rename keeps
  // the mode, so layers set to it keep it. Not asked in Color, whose colors come from the config.
  // `chosen` when the user said the mode was renamed; the others are only renamed because Figma can't move a mode or
  // leave a collection without one.
  const renames: Array<{
    mode: { modeId: string; name: string };
    to: string;
    chosen?: boolean;
  }> = [];
  if (plan.add.length > 0 && !moved) {
    for (const mode of plan.remove) {
      const [answer] = ask({
        id: `mode-renamed:${name}:${mode.modeId}`,
        kind: 'mode-renamed',
        title: `The config doesn’t have the mode “${mode.name}” in ${name}, and adds ${plan.add.map((to) => `“${to}”`).join(', ')}. Was it renamed?`,
        options: [
          { value: SKIP, label: `No, remove “${mode.name}”` },
          ...plan.add.map((to) => ({
            value: `to:${to}`,
            label: `Yes, to “${to}”`,
          })),
        ],
        multiple: false,
        default: [SKIP],
      });
      const to = answer.startsWith('to:') ? answer.slice(3) : null;
      if (to && add.includes(to)) {
        renames.push({ mode, to, chosen: true });
        remove.splice(remove.indexOf(mode), 1);
        add.splice(add.indexOf(to), 1);
        managed.push(mode.modeId);
      } else if (to) {
        // Another mode was already renamed to it, so this one is removed, as it would be without an answer.
        warnings.push(
          `“${mode.name}” in ${name} is removed, as “${to}” is the new name of another mode.`,
        );
      }
    }
  }

  // A mode the user made is kept, unless they choose to remove it.
  const keep: typeof plan.keep = [];
  const removeOwn: typeof plan.keep = [];
  for (const mode of plan.keep) {
    const [answer] = ask({
      id: `extra-mode:${name}:${mode.modeId}`,
      kind: 'extra-mode',
      title: `The mode “${mode.name}” in ${name} isn’t in the config, and wasn’t made by this plugin.`,
      options: [
        { value: 'keep', label: 'Keep it' },
        { value: 'remove', label: 'Remove it' },
      ],
      multiple: false,
      default: ['keep'],
    });
    (answer === 'remove' ? removeOwn : keep).push(mode);
  }

  // In an ordered collection, the config's first mode must be first. Figma can't move a mode, so one in the way is
  // removed and added again at the end. A mode the user made stays where it is.
  const movedIds = new Map<string, string>();
  let removeLast: { modeId: string; name: string } | undefined;
  if (moved) {
    // When the first mode is going and the config's first is new, the first is renamed to it, so it stays first.
    // Layers set to it would show the first color either way, and the modes after it can stay where they are.
    const [first] = collection.modes;
    const wantedFirst = [...new Set(desired)][0];
    if (
      first &&
      wantedFirst &&
      remove.some((mode) => mode.modeId === first.modeId) &&
      add.includes(wantedFirst)
    ) {
      const going = remove.find((mode) => mode.modeId === first.modeId);
      if (going) {
        renames.push({ mode: going, to: wantedFirst });
        remove.splice(remove.indexOf(going), 1);
        add.splice(add.indexOf(wantedFirst), 1);
        managed.push(going.modeId);
      }
    }
    const nameOf = (mode: { modeId: string; name: string }) =>
      renames.find((rename) => rename.mode.modeId === mode.modeId)?.to ??
      (plan.rename?.mode.modeId === mode.modeId ? plan.rename.to : mode.name);
    const removing = new Set(
      [...remove, ...removeOwn].map((mode) => mode.modeId),
    );
    const staying = collection.modes.filter(
      (mode) => !removing.has(mode.modeId),
    );
    const wanted = [...new Set(desired)];
    const previouslyManaged = ownModes;
    // Only the first mode's place matters, as layers without a Color mode get it. The others stay where they are, and
    // new ones are added at the end. To put the config's first color first, the modes before it are removed and added
    // again, or all of them when it's new. Usually none move.
    if (wanted.length > 0) {
      const firstAt = staying.findIndex((mode) => nameOf(mode) === wanted[0]);
      const before = firstAt === -1 ? staying : staying.slice(0, firstAt);
      for (const mode of before) {
        const modeName = nameOf(mode);
        if (wanted.includes(modeName) && previouslyManaged.has(mode.modeId)) {
          movedIds.set(modeName, mode.modeId);
        }
      }
    }
    const remaining = new Set(
      staying
        .filter((mode) => ![...movedIds.values()].includes(mode.modeId))
        .map(nameOf),
    );
    add.splice(0, add.length, ...wanted.filter((n) => !remaining.has(n)));
    // A collection always has a mode. If none would stay, a mode that's going is renamed to the first one added, or
    // else one that moves is only removed once the others are added.
    if (remaining.size === 0 && add.length > 0) {
      const going = remove.find((mode) => !movedIds.has(nameOf(mode)));
      if (going) {
        const to = add.shift() as string;
        renames.push({ mode: going, to });
        remove.splice(remove.indexOf(going), 1);
        managed.push(going.modeId);
      } else {
        const [first] = movedIds;
        if (first) removeLast = { name: first[0], modeId: first[1] };
      }
    }
  }

  // A rename the user didn't choose is how the import replaces a mode, e.g. the first, which must stay so the collection
  // keeps a mode or the first color stays first. To the user, the old mode is gone and the new one added, so that's
  // what's logged.
  const renamed = (
    mode: { modeId: string; name: string },
    to: string,
    chosen?: boolean,
  ) =>
    !chosen
      ? [
          // Not Figma's first mode in a collection the import creates, e.g. "Mode 1".
          ...(isPlanned(mode.modeId)
            ? []
            : [
                {
                  action: 'deleted' as const,
                  kind: 'mode' as const,
                  collection: name,
                  name: mode.name,
                },
              ]),
          {
            action: 'created' as const,
            kind: 'mode' as const,
            collection: name,
            name: to,
          },
        ]
      : {
          action: 'renamed' as const,
          kind: 'mode' as const,
          collection: name,
          name: mode.name,
          to,
        };
  for (const { mode, to, chosen } of [
    ...renames,
    ...(plan.rename ? [{ ...plan.rename, chosen: false }] : []),
  ]) {
    emit({
      op: 'rename-mode',
      collection: collectionId,
      mode: mode.modeId,
      to,
      change: renamed(mode, to, chosen),
    });
  }

  // Modes are removed before others are added, so replacing a mode works in a collection at Figma's mode limit.
  for (const [, modeId] of movedIds) {
    if (modeId === removeLast?.modeId) continue;
    emit({ op: 'remove-mode', collection: collectionId, mode: modeId });
  }
  for (const mode of remove) {
    emit({
      op: 'remove-mode',
      collection: collectionId,
      mode: mode.modeId,
      change: {
        action: 'deleted',
        kind: 'mode',
        collection: name,
        name: mode.name,
      },
    });
  }

  for (const modeName of add) {
    const mode = newId();
    managed.push(mode);
    const from = movedIds.get(modeName);
    if (from) moved?.push({ collectionId, from, to: mode });
    emit({
      op: 'add-mode',
      collection: collectionId,
      mode,
      name: modeName,
      change: {
        action: from ? 'moved' : 'created',
        kind: 'mode',
        collection: name,
        name: modeName,
      },
    });
    // Removed once the first mode is added, which is new, so the collection never has more modes than it ends with,
    // e.g. at Figma's mode limit, or two with one name.
    if (removeLast) {
      emit({
        op: 'remove-mode',
        collection: collectionId,
        mode: removeLast.modeId,
      });
      removeLast = undefined;
    }
  }

  // The user's own modes they chose to remove, once the config's are added, as a collection always has a mode.
  for (const mode of removeOwn) {
    if ((state.collections.get(collectionId)?.modes.length ?? 0) < 2) {
      keep.push(mode);
      continue;
    }
    emit({
      op: 'remove-mode',
      collection: collectionId,
      mode: mode.modeId,
      change: {
        action: 'deleted',
        kind: 'mode',
        collection: name,
        name: mode.name,
      },
    });
  }

  if (keep.length > 0) {
    kept.push(
      keptNote(
        { one: 'mode', many: 'modes' },
        keep.map((mode) => mode.name),
        name,
      ),
    );
  }

  // Every change is done, so modes that were removed can be forgotten.
  const movedFrom = new Set(movedIds.values());
  emit({
    op: 'set-managed-modes',
    collection: collectionId,
    modes: managed.filter((id) => !movedFrom.has(id)),
  });
}

/**
 * Logs what the plan will change, as the import's log will list it after applying: collections and modes, warnings,
 * then variables.
 */
export async function previewVariableChanges(
  before: VariableState,
  plan: VariablePlan,
  log: ImportLog,
  pause: Pause,
): Promise<void> {
  for (const op of plan.ops) {
    // Copies, as the log adds to them, and the plan's ops are logged again when applied.
    log.changes.push(...changesOf(op).map((change) => ({ ...change })));
  }
  log.warnings.push(...plan.warnings);
  log.kept.push(...plan.kept);
  await logVariableChanges(before, plan.after, plan.unwritten, log, pause);
}
