import type { Decisions } from '../engine/questions';
import { applyEffectStyles } from './effect-styles';
import { readFileState, readVariables } from './file-state';
import { createFontCache, preloadAllFonts } from './fonts';
import { type ImportPlan, planImport } from './import-plan';
import { applyLayerModes, readLayerModes } from './layer-modes';
import { createImportLog, type ImportLog } from './log';
import { createPause, type Pause } from './pause';
import { applyTextStyles } from './text-styles';
import type { TokenModel } from './types';
import { logVariableChangesOf } from './variable-changes';
import { createVariableApply } from './variable-sync';

/** Called before each step of the import. Resolves once the UI has had time to show the step. */
export type OnStep = (label: string, note?: string) => Promise<void>;

/** The number of times `planImportInFile` and `applyImport` call `onStep`, so callers can show the steps. */
export const PLAN_STEPS = 1;
export const APPLY_STEPS = 4;
/** The number of times `importToFigma` calls `onStep`. */
export const IMPORT_STEPS = PLAN_STEPS + APPLY_STEPS;

// For steps that make many synchronous Figma API calls, which block Figma until they finish.
export const MAY_FREEZE_NOTE =
  'Figma may stop responding during this step. Keep this window open until it’s done.';

/** Reads the file and plans the import into it. Changes nothing. */
export async function planImportInFile(
  model: TokenModel,
  onStep: OnStep,
  pause: Pause,
  decisions: Decisions = {},
): Promise<ImportPlan> {
  await onStep('Reading the file');
  // Read before anything changes, so the import can be planned from it, and the log can show what changed in
  // variables and in text styles bound to them. Without a progress detail, so the label stays on this step.
  const file = await readFileState(() => pause());
  return planImport(model, file, decisions);
}

/**
 * Applies a plan made by `planImportInFile`, from a file that hasn't changed since. `log` is owned by the caller so
 * it also has the partial log when the import throws.
 */
export async function applyImport(
  plan: ImportPlan,
  log: ImportLog,
  onStep: OnStep,
  pause: Pause,
): Promise<{
  log: ImportLog;
  /** Figma's ID for a variable or mode the plan created, by its planned ID; other IDs as they are. */
  variableId: (planned: string) => string;
}> {
  // Before anything is written, so the file isn't left half-imported.
  if (plan.blockers.length > 0) {
    throw new Error(plan.blockers.join('\n'));
  }
  log.warnings.push(...plan.warnings);
  const fontCache = createFontCache(plan.file.fonts);
  // Layers set to modes that move, found now, as a layer may have been set to one since the plan. Only reads, and
  // only when a mode moves, as it loads every page.
  const layerModes = await readLayerModes(plan.variables.moved, pause);

  // Fonts must be loaded before the variables are written. If text styles from a previous
  // import are already bound to font-family variables, Figma will immediately try to
  // apply the new font family with whatever style the text style currently has —
  // which may include styles like "Bold" that are not in our token structure.
  // Loading all variants of every font family we will use, and of those the file
  // uses now, prevents this. When those variables keep their values, nothing is
  // applied, and the text styles load the fonts they need themselves.
  const preloadStarted = Date.now();
  if (plan.preloadFamilies.length > 0) {
    await preloadAllFonts(plan.preloadFamilies, fontCache);
    log.timings.push(
      `Font preload: ${fontCache.loadedFonts.size} fonts in ${Date.now() - preloadStarted} ms`,
    );
  } else {
    log.timings.push('Font preload: skipped, as no font variables change');
  }

  // Adding a mode makes Figma fill in a value for every variable already in the collection.
  await onStep('Importing variable collections', MAY_FREEZE_NOTE);
  const variables = createVariableApply(plan.variables);
  await logVariableChangesOf(
    plan.file.variables,
    // Writes every variable's value in every mode in one go.
    () =>
      variables.run(log, pause, () =>
        onStep('Importing variables', MAY_FREEZE_NOTE),
      ),
    variables.unwritten,
    readVariables,
    log,
    pause,
  );
  // Layers set to a mode moved to put the config's first mode first get the new mode, so they keep their color.
  await applyLayerModes(layerModes, variables.id, log, pause);

  await onStep('Importing text styles');
  await applyTextStyles(
    plan.textStyles,
    variables.lookup(),
    fontCache,
    log,
    pause,
  );

  await onStep('Importing effect styles');
  await applyEffectStyles(plan.effectStyles, log);

  return { log, variableId: variables.id };
}

/** Plans the import and applies it, unless something blocks it. */
export async function importToFigma(
  model: TokenModel,
  log: ImportLog = createImportLog(),
  onStep: OnStep = async () => {},
  /** Updates the current step's label, e.g. with how many values have been written. */
  onDetail: (label: string) => void = () => {},
): Promise<ImportLog> {
  const pause = createPause(onDetail);
  const plan = await planImportInFile(model, onStep, pause);
  return (await applyImport(plan, log, onStep, pause)).log;
}
