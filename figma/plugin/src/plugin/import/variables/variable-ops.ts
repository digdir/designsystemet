// What applying an import does to the variables, as data: one op per call to Figma. The plan (variable-plan.ts) lists
// them, simulateVariableOp works out what each one does to the file, and createVariableApply (variable-sync.ts) makes
// the calls. IDs are Figma's, or a plan's made-up ones for things it creates; see engine/refs.ts.

import type { ImportChange } from '../../../types';
import type {
  CollectionEntry,
  VariableEntry,
  VariableState,
} from '../file/file-state';
import { toFloat32 } from '../tokens/utils';
import { normalizeScopes } from './scopes';

export type VariableOp =
  /** Figma gives a new collection one mode, `mode`. The import marks it as its own. */
  | {
      op: 'create-collection';
      collection: string;
      mode: string;
      name: string;
      change: ImportChange;
    }
  /**
   * Marks the mode as the import's. A rename the user doesn't see as one, e.g. the first color renamed to keep it
   * first, is logged as the old mode deleted and the new one created.
   */
  | {
      op: 'rename-mode';
      collection: string;
      mode: string;
      to: string;
      change: ImportChange | ImportChange[];
    }
  /** Unmarks the mode once it's removed. No change is logged for a mode that's added again, to move it. */
  | {
      op: 'remove-mode';
      collection: string;
      mode: string;
      change?: ImportChange;
    }
  /** Marks the new mode as the import's. */
  | {
      op: 'add-mode';
      collection: string;
      mode: string;
      name: string;
      change?: ImportChange;
    }
  /** The modes the import manages, once every other change to the collection's modes is done. */
  | { op: 'set-managed-modes'; collection: string; modes: string[] }
  | { op: 'remove-variable'; variable: string }
  /** Marks the new variable as the import's before anything is written to it. */
  | {
      op: 'create-variable';
      variable: string;
      collection: string;
      name: string;
      type: VariableResolvedDataType;
    }
  /** Marks an existing variable with a name from the config as the import's. */
  | { op: 'mark-variable'; variable: string }
  /** Figma may refuse it, which is only a warning. `label` names the variable in the warning. */
  | {
      op: 'set-code-syntax';
      variable: string;
      web: string | null;
      label: string;
    }
  /** Figma may refuse it, which is only a warning. */
  | {
      op: 'set-scopes';
      variable: string;
      scopes: VariableScope[];
      label: string;
    }
  /** An alias's `id` may be a planned one. */
  | { op: 'set-value'; variable: string; mode: string; value: VariableValue };

/** What the log lists for an op. */
export const changesOf = (op: VariableOp): ImportChange[] =>
  'change' in op && op.change ? [op.change].flat() : [];

/** A copy of the state that ops can change without changing the original. */
export function cloneVariableState(state: VariableState): VariableState {
  return {
    collections: new Map(
      [...state.collections].map(([id, collection]) => [
        id,
        {
          ...collection,
          modes: collection.modes.map((mode) => ({ ...mode })),
          managedModeIds: [...collection.managedModeIds],
        },
      ]),
    ),
    variables: new Map(
      [...state.variables].map(([id, variable]) => [
        id,
        {
          ...variable,
          scopes: [...variable.scopes],
          valuesByMode: { ...variable.valuesByMode },
        },
      ]),
    ),
  };
}

/**
 * Changes the state as Figma would change the file, so a plan knows what the file will hold after it. Throws where
 * Figma would refuse, e.g. an alias to a variable that doesn't exist yet, so a plan that lists ops in an order Figma
 * can't follow fails in tests.
 */
export function simulateVariableOp(state: VariableState, op: VariableOp): void {
  switch (op.op) {
    case 'create-collection': {
      // A new collection has one mode, "Mode 1".
      state.collections.set(op.collection, {
        id: op.collection,
        name: op.name,
        modes: [{ modeId: op.mode, name: 'Mode 1' }],
        defaultModeId: op.mode,
        managedModeIds: [op.mode],
      });
      return;
    }
    case 'rename-mode': {
      const collection = getCollection(state, op.collection);
      getMode(collection, op.mode).name = op.to;
      addManaged(collection, op.mode);
      return;
    }
    case 'remove-mode': {
      const collection = getCollection(state, op.collection);
      getMode(collection, op.mode);
      if (collection.modes.length === 1) {
        throw new Error(`Can't remove the last mode of ${collection.name}`);
      }
      collection.modes = collection.modes.filter(
        (mode) => mode.modeId !== op.mode,
      );
      // The first mode is the default.
      collection.defaultModeId = collection.modes[0].modeId;
      collection.managedModeIds = collection.managedModeIds.filter(
        (id) => id !== op.mode,
      );
      for (const variable of variablesIn(state, collection.id)) {
        delete variable.valuesByMode[op.mode];
      }
      return;
    }
    case 'add-mode': {
      const collection = getCollection(state, op.collection);
      // A new mode gets each variable's value in the default mode.
      for (const variable of variablesIn(state, collection.id)) {
        const value = variable.valuesByMode[collection.defaultModeId];
        if (value !== undefined) variable.valuesByMode[op.mode] = value;
      }
      collection.modes.push({ modeId: op.mode, name: op.name });
      addManaged(collection, op.mode);
      return;
    }
    case 'set-managed-modes': {
      getCollection(state, op.collection).managedModeIds = [...op.modes];
      return;
    }
    case 'remove-variable': {
      getVariable(state, op.variable);
      state.variables.delete(op.variable);
      return;
    }
    case 'create-variable': {
      const collection = getCollection(state, op.collection);
      if (
        variablesIn(state, collection.id).some(
          (variable) => variable.name === op.name,
        )
      ) {
        throw new Error(`${collection.name} already has a variable ${op.name}`);
      }
      // A new variable has a value in every mode before anything is written, and every scope. Unchecked in Figma
      // which values; the log leaves them out (see `unwritten`).
      const initial = defaultValue(op.type);
      state.variables.set(op.variable, {
        id: op.variable,
        name: op.name,
        collectionId: collection.id,
        resolvedType: op.type,
        scopes: ['ALL_SCOPES'],
        codeSyntaxWeb: null,
        managed: true,
        valuesByMode: Object.fromEntries(
          collection.modes.map((mode) => [mode.modeId, initial]),
        ),
      });
      return;
    }
    case 'mark-variable': {
      getVariable(state, op.variable).managed = true;
      return;
    }
    case 'set-code-syntax': {
      getVariable(state, op.variable).codeSyntaxWeb = op.web;
      return;
    }
    case 'set-scopes': {
      getVariable(state, op.variable).scopes = [...op.scopes];
      return;
    }
    case 'set-value': {
      const variable = getVariable(state, op.variable);
      getMode(getCollection(state, variable.collectionId), op.mode);
      if (isAlias(op.value)) {
        const target = getVariable(state, op.value.id);
        if (target.resolvedType !== variable.resolvedType) {
          throw new Error(
            `Can't alias ${variable.name}, a ${variable.resolvedType}, to ${target.name}, a ${target.resolvedType}`,
          );
        }
        if (aliasesTo(state, target, variable.id)) {
          throw new Error(`An alias from ${variable.name} would make a loop`);
        }
      }
      // Figma stores numbers as 32-bit floats, and colors with alpha.
      variable.valuesByMode[op.mode] = toFloat32(
        variable.resolvedType === 'COLOR' && !isAlias(op.value)
          ? { a: 1, ...(op.value as RGB | RGBA) }
          : op.value,
      );
      return;
    }
  }
}

/** Whether a variable's scopes differ from `scopes`, in any order. */
export const scopesDiffer = (
  variable: VariableEntry,
  scopes: VariableScope[],
): boolean => normalizeScopes(variable.scopes) !== normalizeScopes(scopes);

export const isAlias = (value: unknown): value is VariableAlias =>
  typeof value === 'object' &&
  value !== null &&
  (value as VariableAlias).type === 'VARIABLE_ALIAS';

function getCollection(state: VariableState, id: string): CollectionEntry {
  const collection = state.collections.get(id);
  if (!collection) throw new Error(`No collection ${id}`);
  return collection;
}

function getMode(collection: CollectionEntry, modeId: string) {
  const mode = collection.modes.find((item) => item.modeId === modeId);
  if (!mode) throw new Error(`${collection.name} has no mode ${modeId}`);
  return mode;
}

function getVariable(state: VariableState, id: string): VariableEntry {
  const variable = state.variables.get(id);
  if (!variable) throw new Error(`No variable ${id}`);
  return variable;
}

const variablesIn = (state: VariableState, collectionId: string) =>
  [...state.variables.values()].filter(
    (variable) => variable.collectionId === collectionId,
  );

function addManaged(collection: CollectionEntry, modeId: string): void {
  if (!collection.managedModeIds.includes(modeId)) {
    collection.managedModeIds.push(modeId);
  }
}

/** Whether following `variable`'s aliases, in any mode, reaches `id`. */
function aliasesTo(
  state: VariableState,
  variable: VariableEntry,
  id: string,
): boolean {
  const seen = new Set<string>();
  const pending = [variable];
  for (let item = pending.pop(); item; item = pending.pop()) {
    if (item.id === id) return true;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    for (const value of Object.values(item.valuesByMode)) {
      const target = isAlias(value) ? state.variables.get(value.id) : undefined;
      if (target) pending.push(target);
    }
  }
  return false;
}

function defaultValue(type: VariableResolvedDataType): VariableValue {
  switch (type) {
    case 'COLOR':
      return { r: 1, g: 1, b: 1, a: 1 };
    case 'FLOAT':
      return 0;
    case 'STRING':
      return '';
    default:
      return false;
  }
}

/**
 * A variable's value with its aliases followed, in the default mode of each collection on the way. This is the value
 * a text style bound to the variable shows; unchecked in Figma for the API.
 */
export function valueInDefaultModes(
  state: VariableState,
  id: string,
): VariableValue | undefined {
  const seen = new Set<string>();
  let current = state.variables.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    const collection = state.collections.get(current.collectionId);
    const value = collection
      ? current.valuesByMode[collection.defaultModeId]
      : undefined;
    if (!isAlias(value)) return value;
    current = state.variables.get(value.id);
  }
  return undefined;
}
