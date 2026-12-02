import type { ImportChange } from '../../types';
import type { CollectionSpec } from './collection-specs';
import { describeValue } from './describe-value';
import { changedValues, type ImportLog } from './log';
import {
  isManaged,
  keptWarning,
  managedModeIds,
  markManaged,
  planModes,
  setManagedModeIds,
  splitLeftovers,
} from './ownership';
import type { Pause } from './pause';
import { normalizeScopes } from './scopes';
import { sameValue } from './utils';

export async function syncCollections(
  specs: CollectionSpec[],
  log: ImportLog,
  pause: Pause,
): Promise<Map<string, VariableCollection>> {
  const existingCollections =
    await figma.variables.getLocalVariableCollectionsAsync();
  const collectionByName = new Map(
    existingCollections.map((item) => [item.name, item]),
  );
  const result = new Map<string, VariableCollection>();

  for (const spec of specs) {
    let collection = collectionByName.get(spec.name);
    if (!collection) {
      collection = figma.variables.createVariableCollection(spec.name);
      // Figma gives a new collection a mode ("Mode 1"). It's the import's, so it can be renamed to the first
      // mode in the config. An existing collection's modes are only the import's if they're marked.
      setManagedModeIds(
        collection,
        collection.modes.map((mode) => mode.modeId),
      );
      log.changes.push({
        action: 'created',
        kind: 'collection',
        collection: spec.name,
        name: spec.name,
      });
    }

    await ensureModes(collection, spec.modeNames, log, pause);
    result.set(spec.name, collection);
  }

  return result;
}

// Only modes the import created are renamed or deleted; see ownership.ts.
export async function ensureModes(
  collection: VariableCollection,
  desiredModeNames: string[],
  log: ImportLog,
  pause: Pause,
): Promise<void> {
  const previouslyManaged = managedModeIds(collection);
  const plan = planModes(collection.modes, desiredModeNames, previouslyManaged);
  const managed = new Set(plan.managed);
  // Saved after each change, together with the IDs saved before, so if a change fails part way (e.g. at
  // Figma's mode limit), every mode the import has made or renamed so far is still marked as its own.
  const saveManaged = () =>
    setManagedModeIds(collection, [...previouslyManaged, ...managed]);

  if (plan.rename) {
    collection.renameMode(plan.rename.mode.modeId, plan.rename.to);
    saveManaged();
    log.changes.push({
      action: 'renamed',
      kind: 'mode',
      collection: collection.name,
      name: plan.rename.mode.name,
      to: plan.rename.to,
    });
  }

  // Modes are removed before others are added, so replacing a mode works in a collection at Figma's mode limit.
  for (const mode of plan.remove) {
    collection.removeMode(mode.modeId);
    log.changes.push({
      action: 'deleted',
      kind: 'mode',
      collection: collection.name,
      name: mode.name,
    });
    await pause(() => `Importing modes in ${collection.name}`);
  }

  for (const modeName of plan.add) {
    managed.add(collection.addMode(modeName));
    saveManaged();
    log.changes.push({
      action: 'created',
      kind: 'mode',
      collection: collection.name,
      name: modeName,
    });
    // Each new mode gets a value for every variable in the collection, so this can be slow.
    await pause(() => `Importing modes in ${collection.name}`);
  }

  if (plan.keep.length > 0) {
    log.warnings.push(
      keptWarning(
        { one: 'mode', many: 'modes' },
        plan.keep.map((mode) => mode.name),
        collection.name,
      ),
    );
  }

  // Every change is done, so the IDs of removed modes can go.
  setManagedModeIds(collection, managed);
}

export async function syncVariables(
  specs: CollectionSpec[],
  collectionMap: Map<string, VariableCollection>,
  log: ImportLog,
  pause: Pause,
): Promise<Map<string, Variable>> {
  const allVariables = await figma.variables.getLocalVariablesAsync();
  // For the log, which names the variables aliases point to. Read now, as a deleted variable's name can't be.
  const variableNames = new Map(
    allVariables.map((variable) => [variable.id, variable.name]),
  );
  const variableName = (id: string) => variableNames.get(id);
  // Counts for the progress label shown while the import pauses.
  const variableCount = specs.reduce(
    (sum, spec) => sum + spec.variables.size,
    0,
  );
  const aliasCount = specs.reduce(
    (sum, spec) =>
      sum +
      [...spec.variables.values()].reduce(
        (modes, variable) =>
          modes +
          [...variable.valuesByMode.values()].filter(
            (value) => value.kind === 'alias',
          ).length,
        0,
      ),
    0,
  );
  let variablesDone = 0;
  let aliasesDone = 0;
  // Values are only written when they differ from what the variable has, so an unchanged value is left alone.
  let valuesWritten = 0;
  let valuesUnchanged = 0;
  // The modes each variable has a value from the config in, written or already the same. A new variable has
  // Figma's default in the others, e.g. where an alias's target is missing, which the log doesn't show as its value.
  const valuesFromConfig = new Set<string>();
  const writeValue = (
    variable: Variable,
    modeId: string,
    value: VariableValue,
  ): void => {
    valuesFromConfig.add(`${variable.id}|${modeId}`);
    if (sameValue(variable.valuesByMode[modeId], value)) {
      valuesUnchanged++;
      return;
    }
    variable.setValueForMode(modeId, value);
    valuesWritten++;
  };
  const started = Date.now();
  const variablesDetail = () =>
    `Importing variables (${variablesDone} of ${variableCount})`;
  const aliasesDetail = () =>
    `Writing aliases (${aliasesDone} of ${aliasCount})`;
  const byCompositeKey = new Map<string, Variable>();
  const variablesByCollection = new Map<string, Map<string, Variable>>();
  const updateChecks: {
    variable: Variable;
    collection: VariableCollection;
    before: VariableSnapshot;
  }[] = [];
  // New variables, whose values are logged once their aliases are written too.
  const createdChecks: {
    variable: Variable;
    collection: VariableCollection;
    change: ImportChange;
  }[] = [];

  for (const spec of specs) {
    const collection = collectionMap.get(spec.name);
    if (!collection) {
      continue;
    }

    const existingInCollection = allVariables.filter(
      (variable) => variable.variableCollectionId === collection.id,
    );
    const variableByName = new Map(
      existingInCollection.map((item) => [item.name, item]),
    );

    // Only variables the import created are deleted; see ownership.ts.
    const leftovers = splitLeftovers(
      existingInCollection,
      new Set(spec.variables.keys()),
      { name: (variable) => variable.name, managed: isManaged },
    );
    for (const variable of leftovers.remove) {
      variable.remove();
      log.changes.push({
        action: 'deleted',
        kind: 'variable',
        collection: collection.name,
        name: variable.name,
      });
      await pause(variablesDetail);
    }
    if (leftovers.keep.length > 0) {
      log.warnings.push(
        keptWarning(
          { one: 'variable', many: 'variables' },
          leftovers.keep.map((variable) => variable.name),
          collection.name,
        ),
      );
    }

    const createdOrExisting = new Map<string, Variable>();
    const modeIdByName = new Map(
      collection.modes.map((mode) => [mode.name, mode.modeId]),
    );

    for (const desired of spec.variables.values()) {
      let variable = variableByName.get(desired.name);

      if (variable && variable.resolvedType !== desired.type) {
        // A variable made by hand is never replaced, so this one is left out of the import.
        if (!isManaged(variable)) {
          log.warnings.push(
            `Skipped variable ${collection.name}/${desired.name} because a variable with that name, made by hand, is a ${variable.resolvedType} and not a ${desired.type}`,
          );
          variablesDone++;
          continue;
        }
        variable.remove();
        log.changes.push({
          action: 'deleted',
          kind: 'variable',
          collection: collection.name,
          name: desired.name,
          reason: `type changed to ${desired.type}`,
        });
        variable = undefined;
      }

      if (!variable) {
        variable = figma.variables.createVariable(
          desired.name,
          collection,
          desired.type,
        );
        variableNames.set(variable.id, variable.name);
        const change: ImportChange = {
          action: 'created',
          kind: 'variable',
          collection: collection.name,
          name: desired.name,
        };
        log.changes.push(change);
        createdChecks.push({ variable, collection, change });
      } else {
        // Snapshot existing variables before anything is written, so they can be logged as updated.
        updateChecks.push({
          variable,
          collection,
          before: snapshotVariable(variable, collection),
        });
      }

      // Marks a new variable as the import's. An existing one with a name from the config, e.g. from an
      // import before marking existed, becomes the import's too, as it's updated from the config.
      // Marked before anything is written or the import pauses, so a variable the import made is never
      // left unmarked if it stops part way, and a later import can still delete or replace it.
      markManaged(variable);

      // Scopes and code syntax are best-effort: Figma rejects some assignments (e.g. an invalid
      // scope combination), and that must not abort the import before values, aliases and
      // styles are written. Log the variable and carry on.
      try {
        syncCodeSyntax(variable, desired.codeSyntax);
      } catch (error) {
        log.warnings.push(
          `Could not set code syntax on ${collection.name}/${desired.name}: ${errorMessage(error)}`,
        );
      }
      try {
        syncScopes(variable, desired.scopes);
      } catch (error) {
        log.warnings.push(
          `Could not set scopes on ${collection.name}/${desired.name}: ${errorMessage(error)}`,
        );
      }

      // Raw values are written right away. Aliases wait for the pass below, as Figma needs
      // an alias's target to exist, and it may be a variable that isn't created yet.
      for (const [modeName, valueSpec] of desired.valuesByMode.entries()) {
        const modeId = modeIdByName.get(modeName);
        if (valueSpec.kind !== 'raw' || !modeId) {
          continue;
        }
        writeValue(variable, modeId, valueSpec.value);
        await pause(variablesDetail);
      }

      createdOrExisting.set(desired.name, variable);
      byCompositeKey.set(`${collection.name}::${desired.name}`, variable);
      variablesDone++;
      await pause(variablesDetail);
    }

    variablesByCollection.set(spec.name, createdOrExisting);
  }

  // Every variable now exists, so aliases can be written.
  for (const spec of specs) {
    const collection = collectionMap.get(spec.name);
    const createdOrExisting = variablesByCollection.get(spec.name);
    if (!collection || !createdOrExisting) {
      continue;
    }

    const modeIdByName = new Map(
      collection.modes.map((mode) => [mode.name, mode.modeId]),
    );
    for (const desired of spec.variables.values()) {
      const variable = createdOrExisting.get(desired.name);
      if (!variable) {
        continue;
      }

      for (const [modeName, valueSpec] of desired.valuesByMode.entries()) {
        if (valueSpec.kind !== 'alias') {
          continue;
        }

        const modeId = modeIdByName.get(modeName);
        const targetVariable = byCompositeKey.get(
          `${valueSpec.collection}::${valueSpec.name}`,
        );
        if (!modeId) {
          continue;
        }

        if (!targetVariable) {
          log.warnings.push(
            `Missing alias target ${valueSpec.collection}/${valueSpec.name} for ${collection.name}/${desired.name}`,
          );
          continue;
        }

        writeValue(
          variable,
          modeId,
          figma.variables.createVariableAlias(targetVariable),
        );
        aliasesDone++;
        await pause(aliasesDetail);
      }
    }
  }

  log.timings.push(
    `Variable values: ${valuesWritten} written, ${valuesUnchanged} unchanged (${Date.now() - started} ms)`,
  );

  for (const { variable, collection, before } of updateChecks) {
    const values = changedValues(
      before,
      snapshotVariable(variable, collection),
      variableName,
    );
    if (values.length > 0) {
      log.changes.push({
        action: 'updated',
        kind: 'variable',
        collection: collection.name,
        name: variable.name,
        values,
      });
    }
    await pause(() => 'Checking what changed');
  }

  for (const { variable, collection, change } of createdChecks) {
    change.values = collection.modes.map((mode) => ({
      field: `value in ${mode.name}`,
      to: valuesFromConfig.has(`${variable.id}|${mode.modeId}`)
        ? describeValue(variable.valuesByMode[mode.modeId], variableName)
        : undefined,
    }));
    await pause(() => 'Checking what changed');
  }

  return byCompositeKey;
}

type VariableSnapshot = Record<string, unknown>;

// The values of a variable, keyed by how they are named in the log. Code syntax and scopes are left out: the
// plugin sets them, not the config, so they are not what a designer needs to check.
function snapshotVariable(
  variable: Variable,
  collection: VariableCollection,
): VariableSnapshot {
  const snapshot: VariableSnapshot = {};
  for (const mode of collection.modes) {
    snapshot[`value in ${mode.name}`] = variable.valuesByMode[mode.modeId];
  }
  return snapshot;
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

// Keeps the WEB code syntax equal to the CSS property the token is built as. Idempotent, so an
// unchanged variable is left alone and a variable that lost its CSS property has the syntax removed.
function syncCodeSyntax(variable: Variable, expected: string | null): void {
  const current = variable.codeSyntax.WEB?.trim() || null;
  if (current === expected) {
    return;
  }
  if (expected) {
    variable.setVariableCodeSyntax('WEB', expected);
  } else {
    variable.removeVariableCodeSyntax('WEB');
  }
}

// Keeps the scopes equal to the spec. Idempotent, so an unchanged variable is left alone.
function syncScopes(variable: Variable, expected: VariableScope[]): void {
  if (normalizeScopes(expected) === normalizeScopes(variable.scopes ?? [])) {
    return;
  }
  variable.scopes = expected;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
