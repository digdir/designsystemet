// Effect styles: planned from the file as read, then applied. Figma effect styles are not mode-aware, so
// scheme-dependent values (the shadow colour) are written for the first theme in the light scheme; see
// getTokenSetLookupOrder.

import {
  answerTo,
  type Decisions,
  type Question,
} from '../../engine/questions';
import type { FileState } from '../file/file-state';
import {
  byGroup,
  groupOptions,
  idsInGroups,
  keptNote,
  markManaged,
  splitLeftovers,
} from '../file/ownership';
import { changedValues, type ImportLog } from '../log';
import { parseColorValue } from '../tokens/color';
import { resolveCompositeValue } from '../tokens/resolver';
import type { TokenModel } from '../tokens/types';
import { parseNumber, sameValue, toFloat32 } from '../tokens/utils';

export type PlannedEffectStyle = {
  /** The style's ID, or a planned one for a new style. */
  id: string;
  name: string;
  create: boolean;
  /** The effects before the import. Not set for a new style. */
  before?: Effect[];
  effects: Effect[];
  /** Whether the effects are written: they differ, or the style is new. */
  write: boolean;
};

export type EffectStylePlan = {
  /** Styles the import made that aren't in the config any more, and the user's own they chose to remove. */
  remove: Array<{ id: string; name: string }>;
  warnings: string[];
  /** The user's own styles that are kept, though they aren't in the config; see `keptNote`. */
  kept: string[];
  /** Whether to remove the user's own styles that aren't in the config. By default they're kept. */
  questions: Question[];
  styles: PlannedEffectStyle[];
};

export function planEffectStyles(
  model: TokenModel,
  tokenSetOrder: string[],
  file: FileState,
  newId: () => string,
  decisions: Decisions = {},
): EffectStylePlan {
  const desired = model.flatTokens.filter(
    (token) =>
      token.tokenSet === 'semantic/style' && token.type === 'boxShadow',
  );
  const existing = [...file.effectStyles.values()];
  const desiredNames = new Set(desired.map((token) => token.figmaName));
  const warnings: string[] = [];
  const keptNotes: string[] = [];

  // Only styles the import created, under the name it gave them, are deleted; see ownership.ts. One renamed or
  // duplicated by hand counts as the user's and is kept. The import's own styles count wherever they are (e.g. if
  // the names it gives change); other styles only count under shadow/, where they're kept and reported.
  const leftovers = splitLeftovers(
    existing.filter(
      (style) => style.name.startsWith('shadow/') || style.managed,
    ),
    desiredNames,
    { name: (style) => style.name, managed: (style) => style.managed },
  );
  const questions: Question[] = [];
  // The user's own are kept, unless they choose to remove them, by group.
  const groups = byGroup(leftovers.keep);
  let chosen = new Set<string>();
  if (groups.size > 0) {
    const question: Question = {
      id: 'extra-effect-styles',
      kind: 'extra-styles',
      title:
        'Effect styles that aren’t in the config, and weren’t made by this plugin, by group. Remove any?',
      options: groupOptions(groups, 'effect styles'),
      multiple: true,
      default: [],
    };
    questions.push(question);
    chosen = idsInGroups(groups, answerTo(question, decisions));
  }
  const kept = leftovers.keep.filter((style) => !chosen.has(style.id));
  if (kept.length > 0) {
    keptNotes.push(
      keptNote(
        { one: 'effect style', many: 'effect styles' },
        kept.map((style) => style.name),
      ),
    );
  }

  const styles: PlannedEffectStyle[] = [];
  for (const token of desired) {
    const styleName = token.figmaName;
    const resolved = resolveCompositeValue(
      token.value,
      model,
      tokenSetOrder,
    ) as Array<Record<string, unknown>> | null;

    if (!Array.isArray(resolved)) {
      warnings.push(
        `Skipped effect style ${styleName} because it could not be resolved`,
      );
      continue;
    }

    const effects = resolved
      .map((shadow) => toShadowEffect(shadow))
      .filter((effect): effect is Effect => effect !== null);
    const style = existing.find((item) => item.name === styleName);
    styles.push({
      id: style?.id ?? newId(),
      name: styleName,
      create: !style,
      before: style?.effects,
      effects,
      write: !style || !sameEffects(style.effects, effects),
    });
  }

  return {
    remove: [
      ...leftovers.remove,
      ...leftovers.keep.filter((style) => chosen.has(style.id)),
    ].map(({ id, name }) => ({ id, name })),
    warnings,
    kept: keptNotes,
    styles,
    questions,
  };
}

/** Logs what the plan will change, as applying it will. */
export function previewEffectStyles(
  plan: EffectStylePlan,
  log: ImportLog,
): void {
  log.warnings.push(...plan.warnings);
  log.kept.push(...plan.kept);
  for (const { name } of plan.remove) {
    log.changes.push({ action: 'deleted', kind: 'effect-style', name });
  }
  for (const style of plan.styles) {
    if (style.create) {
      log.changes.push({
        action: 'created',
        kind: 'effect-style',
        name: style.name,
      });
    } else if (style.write) {
      logUpdated(style, toFloat32(style.effects), log);
    }
  }
}

export async function applyEffectStyles(
  plan: EffectStylePlan,
  log: ImportLog,
): Promise<void> {
  const styles = new Map(
    (await figma.getLocalEffectStylesAsync()).map((style) => [style.id, style]),
  );
  log.warnings.push(...plan.warnings);
  log.kept.push(...plan.kept);

  for (const { id, name } of plan.remove) {
    styles.get(id)?.remove();
    log.changes.push({ action: 'deleted', kind: 'effect-style', name });
  }

  for (const planned of plan.styles) {
    let style = styles.get(planned.id);
    if (planned.create) {
      style = figma.createEffectStyle();
      style.name = planned.name;
      log.changes.push({
        action: 'created',
        kind: 'effect-style',
        name: planned.name,
      });
    }
    if (!style) {
      throw new Error(`Effect style ${planned.name} not found`);
    }
    // An existing style with a name from the config becomes the import's too, as it's updated from the config.
    markManaged(style);

    if (planned.write) {
      style.effects = planned.effects;
      if (!planned.create) logUpdated(planned, style.effects, log);
    }
  }
}

function logUpdated(
  style: PlannedEffectStyle,
  after: readonly Effect[],
  log: ImportLog,
): void {
  const values = changedValues(
    { Shadows: style.before ?? [] },
    { Shadows: after },
  );
  if (values.length > 0) {
    log.changes.push({
      action: 'updated',
      kind: 'effect-style',
      name: style.name,
      values,
    });
  }
}

/** Whether the style already has these effects. Only the fields the import writes are compared. */
function sameEffects(current: readonly Effect[], desired: Effect[]): boolean {
  return (
    current.length === desired.length &&
    desired.every((effect, index) => sameValue(current[index], effect))
  );
}

function toShadowEffect(shadow: Record<string, unknown>): Effect | null {
  const color = parseColorValue(shadow.color);
  if (!color) {
    return null;
  }

  return {
    type: 'DROP_SHADOW',
    visible: true,
    blendMode: 'NORMAL',
    color,
    offset: {
      x: parseNumber(shadow.x) || 0,
      y: parseNumber(shadow.y) || 0,
    },
    radius: parseNumber(shadow.blur) || 0,
    spread: parseNumber(shadow.spread) || 0,
  };
}
