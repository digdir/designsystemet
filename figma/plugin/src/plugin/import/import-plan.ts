// An import, planned from the file as read and the config's token model, without changing anything. The plan can be
// previewed as the log the import will have, and applied by importToFigma.

import type { Decisions, Question } from '../engine/questions';
import { createRefs } from '../engine/refs';
import { buildCollectionSpecs } from './collection-specs';
import {
  type EffectStylePlan,
  planEffectStyles,
  previewEffectStyles,
} from './effect-styles';
import type { FileState } from './file-state';
import {
  collectFontFamilies,
  collectFontFamiliesInFile,
  missingFontsMessage,
  willChangeFontVariables,
} from './fonts';
import type { LayerMode } from './layer-modes';
import { createImportLog, type ImportLog } from './log';
import type { Pause } from './pause';
import { getTokenSetLookupOrder } from './resolver';
import {
  planTextStyles,
  previewTextStyles,
  type TextStylePlan,
} from './text-styles';
import type { TokenModel } from './types';
import {
  planVariables,
  previewVariableChanges,
  type VariablePlan,
} from './variable-plan';

export type ImportPlan = {
  /** The file as it was read for the plan. */
  file: FileState;
  /** Why the import can't run, e.g. fonts that aren't in Figma. Checked before anything is written. */
  blockers: string[];
  /** From reading the config, e.g. tokens that couldn't be resolved. */
  warnings: string[];
  variables: VariablePlan;
  textStyles: TextStylePlan;
  effectStyles: EffectStylePlan;
  /** What the user can decide, e.g. whether to remove modes that aren't in the config. Defaults keep things. */
  questions: Question[];
  /** Layers set to modes that move; see layer-modes.ts. Read by `planImportInFile`, as it loads every page. */
  layerModes: LayerMode[];
  /**
   * Font families to load every style of before the variables are written, as Figma applies a new font variable
   * value to the text styles bound to it straight away. Empty when no font variable changes.
   */
  preloadFamilies: string[];
};

export function planImport(
  model: TokenModel,
  file: FileState,
  /** Answers to the plan's questions; see `ImportPlan.questions`. */
  decisions: Decisions = {},
): ImportPlan {
  const tokenSetOrder = getTokenSetLookupOrder(model);
  const specLog = createImportLog();
  const specs = buildCollectionSpecs(model, tokenSetOrder, specLog);
  const fontFamilies = collectFontFamilies(specs);
  const missingFonts = missingFontsMessage(fontFamilies, file.fonts);
  const newId = createRefs();
  const variables = planVariables(specs, file.variables, newId, decisions);
  const textStyles = planTextStyles(
    model,
    tokenSetOrder,
    file,
    variables,
    newId,
    decisions,
  );
  const effectStyles = planEffectStyles(
    model,
    tokenSetOrder,
    file,
    newId,
    decisions,
  );

  return {
    file,
    blockers: missingFonts ? [missingFonts] : [],
    warnings: specLog.warnings,
    variables,
    textStyles,
    effectStyles,
    questions: [
      ...variables.questions,
      ...textStyles.questions,
      ...effectStyles.questions,
    ],
    layerModes: [],
    preloadFamilies: willChangeFontVariables(specs, file.variables)
      ? [...new Set([...fontFamilies, ...collectFontFamiliesInFile(file)])]
      : [],
  };
}

/** Logs what applying the plan will do, as the import's log will list it. */
export async function previewImport(
  plan: ImportPlan,
  log: ImportLog,
  pause: Pause,
): Promise<void> {
  log.warnings.push(...plan.warnings);
  await previewVariableChanges(plan.file.variables, plan.variables, log, pause);
  previewTextStyles(plan.textStyles, log);
  previewEffectStyles(plan.effectStyles, log);
}
