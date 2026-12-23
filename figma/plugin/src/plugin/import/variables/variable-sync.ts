// Applies a variable plan (variable-plan.ts) to the file: one Figma call per op. Marks are written together with what
// they mark, e.g. a new variable is marked as the import's right after it's created, so if Figma stops the import part
// way, a later import still knows what's its own and can remove or replace it (see ownership.ts).

import type { Pause } from '../../engine/pause';
import {
  managedModeIds,
  markManaged,
  setManagedModeIds,
} from '../file/ownership';
import type { ImportLog } from '../log';
import { changesOf, isAlias, type VariableOp } from './variable-ops';
import type { VariablePlan } from './variable-plan';

export type VariableApply = {
  /** Makes the plan's changes. Calls `onVariables` once the collections and modes are done. */
  run: (
    log: ImportLog,
    pause: Pause,
    onVariables?: () => Promise<void>,
  ) => Promise<void>;
  /** The import's variables by `${collection}::${name}`; see findVariable. Complete once `run` is done. */
  lookup: () => Map<string, Variable>;
  /** Figma's ID for something the plan created, e.g. a mode, once it's created; or the ID as it is. */
  id: (planned: string) => string;
  /**
   * `${variable id}|${mode id}` for values new variables didn't get, so far: from the config, an alias to a missing
   * variable or a mode the user made, and every value not written yet if `run` stopped. They hold Figma's default.
   */
  unwritten: () => Set<string>;
};

export function createVariableApply(plan: VariablePlan): VariableApply {
  /** Figma's IDs for the things the plan created. */
  const ids = new Map<string, string>();
  const id = (planned: string) => ids.get(planned) ?? planned;
  const collections = new Map<string, VariableCollection>();
  const variables = new Map<string, Variable>();
  const created = new Map<string, VariableCollection>();
  const written = new Set<string>();

  const collectionOf = (planned: string): VariableCollection => {
    const collection = collections.get(id(planned));
    if (!collection) throw new Error(`Collection ${planned} not found`);
    return collection;
  };
  const variableOf = (planned: string): Variable => {
    const variable = variables.get(id(planned));
    if (!variable) throw new Error(`Variable ${planned} not found`);
    return variable;
  };
  const addManaged = (collection: VariableCollection, modeId: string) =>
    setManagedModeIds(collection, [...managedModeIds(collection), modeId]);

  async function run(
    log: ImportLog,
    pause: Pause,
    onVariables: () => Promise<void> = async () => {},
  ): Promise<void> {
    for (const collection of await figma.variables.getLocalVariableCollectionsAsync()) {
      collections.set(collection.id, collection);
    }
    for (const variable of await figma.variables.getLocalVariablesAsync()) {
      variables.set(variable.id, variable);
    }
    log.warnings.push(...plan.warnings);
    log.kept.push(...plan.kept);

    // Counts for the progress label shown while the import pauses.
    const variableCount = plan.ops.filter(
      (op) => op.op === 'create-variable' || op.op === 'mark-variable',
    ).length;
    const aliasCount = plan.ops.filter(
      (op) => op.op === 'set-value' && isAlias(op.value),
    ).length;
    let variablesDone = 0;
    let aliasesDone = 0;
    let valuesWritten = 0;
    const started = Date.now();

    for (const [index, op] of plan.ops.entries()) {
      if (index === plan.variablesStart) await onVariables();
      apply(op, log);
      if (op.op === 'create-variable' || op.op === 'mark-variable') {
        variablesDone++;
      }
      if (op.op === 'set-value') {
        valuesWritten++;
        if (isAlias(op.value)) aliasesDone++;
      }
      // Copies, as the log adds to them, and the same plan may have been previewed.
      log.changes.push(...changesOf(op).map((change) => ({ ...change })));
      await pause(() =>
        index < plan.variablesStart && 'collection' in op
          ? `Importing modes in ${collectionOf(op.collection).name}`
          : aliasesDone > 0
            ? `Writing aliases (${aliasesDone} of ${aliasCount})`
            : `Importing variables (${variablesDone} of ${variableCount})`,
      );
    }
    if (plan.ops.length === plan.variablesStart) await onVariables();

    log.timings.push(
      `Variable values: ${valuesWritten} written, ${plan.unchangedValues} unchanged (${Date.now() - started} ms)`,
    );
  }

  function apply(op: VariableOp, log: ImportLog): void {
    switch (op.op) {
      case 'create-collection': {
        const collection = figma.variables.createVariableCollection(op.name);
        collections.set(collection.id, collection);
        ids.set(op.collection, collection.id);
        ids.set(op.mode, collection.modes[0].modeId);
        // Figma's "Mode 1" is the import's, so it can be renamed to the first mode in the config.
        setManagedModeIds(
          collection,
          collection.modes.map((mode) => mode.modeId),
        );
        return;
      }
      case 'rename-mode': {
        const collection = collectionOf(op.collection);
        collection.renameMode(id(op.mode), op.to);
        addManaged(collection, id(op.mode));
        return;
      }
      case 'remove-mode': {
        const collection = collectionOf(op.collection);
        const modeId = id(op.mode);
        collection.removeMode(modeId);
        setManagedModeIds(
          collection,
          [...managedModeIds(collection)].filter((item) => item !== modeId),
        );
        return;
      }
      case 'add-mode': {
        const collection = collectionOf(op.collection);
        const modeId = collection.addMode(op.name);
        ids.set(op.mode, modeId);
        addManaged(collection, modeId);
        return;
      }
      case 'set-managed-modes': {
        setManagedModeIds(collectionOf(op.collection), op.modes.map(id));
        return;
      }
      case 'remove-variable': {
        const variable = variableOf(op.variable);
        variable.remove();
        variables.delete(variable.id);
        return;
      }
      case 'create-variable': {
        const collection = collectionOf(op.collection);
        const variable = figma.variables.createVariable(
          op.name,
          collection,
          op.type,
        );
        // Marked before anything is written or the import pauses, so a variable the import made is never left
        // unmarked if it stops part way.
        markManaged(variable);
        variables.set(variable.id, variable);
        ids.set(op.variable, variable.id);
        created.set(variable.id, collection);
        return;
      }
      case 'mark-variable': {
        markManaged(variableOf(op.variable));
        return;
      }
      // Scopes and code syntax are best-effort: Figma rejects some (e.g. an invalid scope combination), and that must
      // not stop the import before values, aliases and styles are written.
      case 'set-code-syntax': {
        const variable = variableOf(op.variable);
        try {
          if (op.web) {
            variable.setVariableCodeSyntax('WEB', op.web);
          } else {
            variable.removeVariableCodeSyntax('WEB');
          }
        } catch (error) {
          log.warnings.push(
            `Could not set code syntax on ${op.label}: ${errorMessage(error)}`,
          );
        }
        return;
      }
      case 'set-scopes': {
        const variable = variableOf(op.variable);
        try {
          variable.scopes = op.scopes;
        } catch (error) {
          log.warnings.push(
            `Could not set scopes on ${op.label}: ${errorMessage(error)}`,
          );
        }
        return;
      }
      case 'set-value': {
        const variable = variableOf(op.variable);
        const modeId = id(op.mode);
        variable.setValueForMode(
          modeId,
          isAlias(op.value)
            ? figma.variables.createVariableAlias(variableOf(op.value.id))
            : op.value,
        );
        written.add(`${variable.id}|${modeId}`);
        return;
      }
    }
  }

  return {
    run,
    id,
    lookup: () =>
      new Map(
        [...plan.lookup].flatMap(([key, planned]) => {
          const variable = variables.get(id(planned));
          return variable ? [[key, variable] as const] : [];
        }),
      ),
    unwritten: () => {
      const unwritten = new Set<string>();
      for (const [variableId, collection] of created) {
        for (const mode of collection.modes) {
          const key = `${variableId}|${mode.modeId}`;
          if (!written.has(key)) unwritten.add(key);
        }
      }
      return unwritten;
    },
  };
}

export function findVariable(
  variableLookup: Map<string, Variable>,
  collectionName: string,
  variableName: string | null,
): Variable | null {
  if (!variableName) {
    return null;
  }

  return variableLookup.get(`${collectionName}::${variableName}`) || null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
