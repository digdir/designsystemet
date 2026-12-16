// Text styles: planned from the file as read and the variable plan, then applied. Figma text styles are not
// mode-aware, so theme-dependent values (the font family) are written for the first theme; see
// getTokenSetLookupOrder.

import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import type { Pause } from '../../engine/pause';
import {
  answerTo,
  type Decisions,
  type Question,
} from '../../engine/questions';
import type { FileState, TextStyleFields } from '../file/file-state';
import {
  byGroup,
  groupOptions,
  idsInGroups,
  keptNote,
  markManaged,
  splitLeftovers,
} from '../file/ownership';
import { changedValues, type ImportLog } from '../log';
import { resolveCompositeValue } from '../tokens/resolver';
import type { TokenModel } from '../tokens/types';
import {
  parseNumber,
  pathToFigmaName,
  sameValue,
  toFloat32,
} from '../tokens/utils';
import { valueInDefaultModes } from '../variables/variable-ops';
import type { VariablePlan } from '../variables/variable-plan';
import {
  ensureFontLoaded,
  type FontCache,
  findFontName,
  fontsOfFamilies,
} from './fonts';

type TextStyleField = keyof TextStyleFields;

/** A variable a field is bound to: its key in the variable plan's lookup, and its ID, planned for a new one. */
type Binding = { key: string; id: string } | null;

export type PlannedTextStyle = {
  /** The style's ID, or a planned one for a new style. */
  id: string;
  name: string;
  create: boolean;
  /** The values as the log names them, before the import. Not set for a new style. */
  before?: Record<string, unknown>;
  /** The values as the log names them, after the import. */
  after: Record<string, unknown>;
  /** Loaded before the first write, as Figma needs a text style's fonts loaded to write to it. */
  fonts: FontName[];
  writes: Array<{ field: TextStyleField; value: unknown }>;
  binds: Array<{ field: VariableBindableTextField; variable: Binding }>;
};

export type TextStylePlan = {
  /** Styles the import made that aren't in the config any more, and the user's own they chose to remove. */
  remove: Array<{ id: string; name: string }>;
  warnings: string[];
  /** The user's own styles that are kept, though they aren't in the config; see `keptNote`. */
  kept: string[];
  /** Whether to remove the user's own styles that aren't in the config. By default they're kept. */
  questions: Question[];
  styles: PlannedTextStyle[];
};

// Figma documents Inter Regular at 12 for a new text style; the other values are unchecked.
const NEW_TEXT_STYLE: TextStyleFields = {
  fontName: { family: 'Inter', style: 'Regular' },
  fontSize: 12,
  lineHeight: { unit: 'AUTO' },
  letterSpacing: { unit: 'PERCENT', value: 0 },
  paragraphSpacing: 0,
  paragraphIndent: 0,
  textCase: 'ORIGINAL',
  textDecoration: 'NONE',
};

/** Which fields each binding sets, so a write to a field can be followed by binding it again. */
const BOUND_FIELD: Record<VariableBindableTextField, TextStyleField | null> = {
  fontFamily: 'fontName',
  fontStyle: 'fontName',
  fontWeight: 'fontName',
  fontSize: 'fontSize',
  lineHeight: 'lineHeight',
  letterSpacing: 'letterSpacing',
  paragraphSpacing: 'paragraphSpacing',
  paragraphIndent: 'paragraphIndent',
};

export function planTextStyles(
  model: TokenModel,
  tokenSetOrder: string[],
  file: FileState,
  variables: VariablePlan,
  newId: () => string,
  decisions: Decisions = {},
): TextStylePlan {
  const desired = model.flatTokens.filter(
    (token) =>
      token.tokenSet === 'semantic/style' && token.type === 'typography',
  );
  const existing = [...file.textStyles.values()];
  const desiredNames = new Set(desired.map((token) => token.figmaName));
  const fontCache: FontCache = {
    availableFonts: file.fonts.map((fontName) => ({ fontName })),
    loadedFonts: new Set(),
  };
  const warnings: string[] = [];
  const keptNotes: string[] = [];

  // Only styles the import created, under the name it gave them, are deleted; see ownership.ts. One renamed or
  // duplicated by hand counts as the user's and is kept. The import's own styles count wherever they are (e.g. if
  // the names it gives change); other styles only count under typography/, where they're kept and reported.
  const leftovers = splitLeftovers(
    existing.filter(
      (style) => style.name.startsWith('typography/') || style.managed,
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
      id: 'extra-text-styles',
      kind: 'extra-styles',
      title:
        'Text styles that aren’t in the config, and weren’t made by this plugin, by group. Remove any?',
      options: groupOptions(groups, 'text styles'),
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
        { one: 'text style', many: 'text styles' },
        kept.map((style) => style.name),
      ),
    );
  }

  const binding = (collection: string, name: string | null): Binding => {
    if (!name) return null;
    const key = `${collection}::${name}`;
    const id = variables.lookup.get(key);
    return id ? { key, id } : null;
  };
  // The fields a style shows once the variables are written: a bound field has its variable's value. A field that
  // stays bound to a variable whose value doesn't change keeps what Figma shows now, as Figma may resolve the value
  // a little differently, e.g. the font, and the plan would otherwise list a change that isn't one.
  const shown = (
    raw: TextStyleFields,
    bound: Partial<Record<VariableBindableTextField, string>>,
    boundNow: Partial<Record<VariableBindableTextField, string>>,
  ): TextStyleFields => {
    const value = (field: VariableBindableTextField) => {
      const id = bound[field];
      if (!id) return undefined;
      const after = valueInDefaultModes(variables.after, id);
      const unchanged =
        boundNow[field] === id &&
        sameValue(valueInDefaultModes(file.variables, id), after);
      return unchanged ? undefined : after;
    };
    const family = value('fontFamily');
    const style = value('fontStyle');
    const size = value('fontSize');
    const lineHeight = value('lineHeight');
    const letterSpacing = value('letterSpacing');
    return {
      ...raw,
      fontName:
        typeof family === 'string' || typeof style === 'string'
          ? {
              family: typeof family === 'string' ? family : raw.fontName.family,
              style: typeof style === 'string' ? style : raw.fontName.style,
            }
          : raw.fontName,
      fontSize: typeof size === 'number' ? size : raw.fontSize,
      lineHeight:
        typeof lineHeight === 'number'
          ? { unit: 'PIXELS', value: lineHeight }
          : raw.lineHeight,
      letterSpacing:
        typeof letterSpacing === 'number'
          ? { unit: 'PIXELS', value: letterSpacing }
          : raw.letterSpacing,
    };
  };

  const styles: PlannedTextStyle[] = [];
  for (const token of desired) {
    const styleName = token.figmaName;
    const styleValue = resolveCompositeValue(
      token.value,
      model,
      tokenSetOrder,
    ) as Record<string, unknown> | null;

    if (!styleValue) {
      warnings.push(
        `Skipped text style ${styleName} because it could not be resolved`,
      );
      continue;
    }

    const fontFamily =
      typeof styleValue.fontFamily === 'string'
        ? styleValue.fontFamily
        : 'Inter';
    const fontWeight =
      typeof styleValue.fontWeight === 'string'
        ? styleValue.fontWeight
        : 'Regular';
    const fontName = findFontName(fontCache, fontFamily, fontWeight);
    if (!fontName) {
      warnings.push(
        `Skipped text style ${styleName} because font ${fontFamily} ${fontWeight} is unavailable`,
      );
      continue;
    }

    const fontSize = parseNumber(styleValue.fontSize) || 16;
    const fontFamilyVariable = binding(FIGMA_COLLECTION.THEME, 'font-family');
    const fontStyleVariable =
      typeof styleValue.fontWeight === 'string'
        ? binding(
            FIGMA_COLLECTION.THEME,
            `font-weight/${styleValue.fontWeight.toLowerCase()}`,
          )
        : null;
    const fontSizeVariable =
      typeof token.value === 'object' &&
      token.value &&
      'fontSize' in token.value
        ? binding(
            FIGMA_COLLECTION.SIZE,
            normalizeFontSizeReference(
              (token.value as Record<string, unknown>).fontSize,
            ),
          )
        : null;

    const style = existing.find((item) => item.name === styleName);
    const create = !style;
    const raw: TextStyleFields = { ...(style?.fields ?? NEW_TEXT_STYLE) };
    const boundBefore = { ...(style?.bound ?? {}) };
    const bound = { ...boundBefore };
    const current = shown(raw, boundBefore, boundBefore);

    // Figma does work for every write to a text style, even when the value is the same as before, which made
    // re-importing an unchanged config take tens of seconds. So only what differs is written, except to a new style,
    // which gets every value: a mistake in what the plan thinks a new style has can't leave a value out.
    const writes: PlannedTextStyle['writes'] = [];
    const written = new Set<TextStyleField>();
    const write = (field: TextStyleField, value: unknown) => {
      if (!create && sameValue(current[field], value)) return;
      writes.push({ field, value });
      written.add(field);
      (raw as Record<TextStyleField, unknown>)[field] = toFloat32(value);
    };
    // A value bound to a variable comes from the variable, so the raw value is only written when there's no
    // variable. Writing it anyway unbinds the variable, which is then bound again, on every import.
    if (!fontFamilyVariable || !fontStyleVariable) {
      write('fontName', fontName);
    }
    if (!fontSizeVariable) {
      write('fontSize', fontSize);
    }
    write('lineHeight', toLineHeight(styleValue.lineHeight, fontSize));
    write('letterSpacing', toLetterSpacing(styleValue.letterSpacing));
    write('paragraphSpacing', parseNumber(styleValue.paragraphSpacing) || 0);
    write('paragraphIndent', parseNumber(styleValue.paragraphIndent) || 0);
    write('textCase', toTextCase(styleValue.textCase));
    write('textDecoration', toTextDecoration(styleValue.textDecoration));

    // A field that was written is bound again when it has a variable, in case Figma unbound it.
    const binds: PlannedTextStyle['binds'] = [];
    const bindings: Array<[VariableBindableTextField, Binding]> = [
      ['fontFamily', fontFamilyVariable],
      ['fontStyle', fontStyleVariable],
      ['fontSize', fontSizeVariable],
      ['lineHeight', null],
      ['letterSpacing', null],
    ];
    for (const [field, variable] of bindings) {
      const writtenField = BOUND_FIELD[field];
      const rewrite =
        variable !== null && writtenField !== null && written.has(writtenField);
      if ((boundBefore[field] ?? null) !== (variable?.id ?? null) || rewrite) {
        binds.push({ field, variable });
        if (variable) {
          bound[field] = variable.id;
        } else {
          delete bound[field];
        }
      }
    }

    // Figma needs a text style's current font, and the one it gets, loaded before anything on it is written. A
    // style that changes font family goes through the new family with the current font style when the variables
    // are bound, so every style of both families is loaded then.
    let fonts: FontName[] = [];
    if (writes.length > 0 || binds.length > 0) {
      const from = current.fontName;
      fonts =
        from.family !== fontName.family
          ? fontsOfFamilies(file.fonts, [from.family, fontName.family])
          : [
              ...file.fonts.filter(
                (font) =>
                  font.family === from.family && font.style === from.style,
              ),
              fontName,
            ];
    }

    styles.push({
      id: style?.id ?? newId(),
      name: styleName,
      create,
      before:
        style &&
        snapshot(style.fields, boundNames(style.bound, file.variables)),
      after: snapshot(
        shown(raw, bound, boundBefore),
        boundNames(bound, variables.after),
      ),
      fonts,
      writes,
      binds,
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
export function previewTextStyles(plan: TextStylePlan, log: ImportLog): void {
  log.warnings.push(...plan.warnings);
  log.kept.push(...plan.kept);
  for (const { name } of plan.remove) {
    log.changes.push({ action: 'deleted', kind: 'text-style', name });
  }
  for (const style of plan.styles) {
    if (style.create) {
      log.changes.push({
        action: 'created',
        kind: 'text-style',
        name: style.name,
      });
      continue;
    }
    const values = changedValues(style.before ?? {}, style.after);
    if (values.length > 0) {
      log.changes.push({
        action: 'updated',
        kind: 'text-style',
        name: style.name,
        values,
      });
    }
  }
}

export async function applyTextStyles(
  plan: TextStylePlan,
  /** The import's variables, by `${collection}::${name}`. */
  variableLookup: Map<string, Variable>,
  fontCache: FontCache,
  log: ImportLog,
  pause: Pause,
): Promise<void> {
  const styles = new Map(
    (await figma.getLocalTextStylesAsync()).map((style) => [style.id, style]),
  );
  log.warnings.push(...plan.warnings);
  log.kept.push(...plan.kept);

  for (const { id, name } of plan.remove) {
    styles.get(id)?.remove();
    log.changes.push({ action: 'deleted', kind: 'text-style', name });
  }

  for (const [index, planned] of plan.styles.entries()) {
    await pause(
      () => `Importing text styles (${index + 1} of ${plan.styles.length})`,
    );
    let style = styles.get(planned.id);
    if (planned.create) {
      style = figma.createTextStyle();
      style.name = planned.name;
      log.changes.push({
        action: 'created',
        kind: 'text-style',
        name: planned.name,
      });
    }
    if (!style) {
      throw new Error(`Text style ${planned.name} not found`);
    }
    // An existing style with a name from the config becomes the import's too, as it's updated from the config.
    markManaged(style);

    for (const font of planned.fonts) {
      await ensureFontLoaded(fontCache, font);
    }
    for (const { field, value } of planned.writes) {
      (style as unknown as Record<TextStyleField, unknown>)[field] = value;
    }
    for (const { field, variable } of planned.binds) {
      const target = variable ? variableLookup.get(variable.key) : null;
      if (variable && !target) {
        throw new Error(`Variable ${variable.key} not found`);
      }
      style.setBoundVariable(field, target ?? null);
    }

    if (planned.before) {
      const values = changedValues(
        planned.before,
        snapshot(style as TextStyleFields, await boundVariableNames(style)),
      );
      if (values.length > 0) {
        log.changes.push({
          action: 'updated',
          kind: 'text-style',
          name: planned.name,
          values,
        });
      }
    }
  }
}

/** The fields the import binds to variables, and how the log names the variable each is bound to. */
const LOGGED_BINDINGS: Array<[VariableBindableTextField, string]> = [
  ['fontFamily', 'Font family variable'],
  ['fontStyle', 'Font style variable'],
  ['fontSize', 'Font size variable'],
  ['lineHeight', 'Line height variable'],
  ['letterSpacing', 'Letter spacing variable'],
];

/** The names of the variables a style's fields are bound to, from their IDs. */
function boundNames(
  bound: Partial<Record<VariableBindableTextField, string>>,
  state: { variables: Map<string, { name: string }> },
): Partial<Record<VariableBindableTextField, string>> {
  return Object.fromEntries(
    Object.entries(bound).flatMap(([field, id]) => {
      const name = id && state.variables.get(id)?.name;
      return name ? [[field, name]] : [];
    }),
  );
}

/** The names of the variables a style in the file is bound to, as it is after the import wrote to it. */
async function boundVariableNames(
  style: TextStyle,
): Promise<Partial<Record<VariableBindableTextField, string>>> {
  const names: Partial<Record<VariableBindableTextField, string>> = {};
  for (const [field] of LOGGED_BINDINGS) {
    const alias = style.boundVariables?.[field];
    const variable =
      alias && (await figma.variables.getVariableByIdAsync(alias.id));
    if (variable) names[field] = variable.name;
  }
  return names;
}

// The parts of a text style the import writes, keyed by how they are named in the log. A bound field shows its
// variable's value, and the variable it's bound to is logged too, so binding a field to another variable is a change.
function snapshot(
  fields: TextStyleFields,
  bound: Partial<Record<VariableBindableTextField, string>>,
): Record<string, unknown> {
  return {
    // Only the family and style, in this order, so a font Figma gives with other keys or another order is the same.
    Font: { family: fields.fontName.family, style: fields.fontName.style },
    'Font size': fields.fontSize,
    'Line height': fields.lineHeight,
    'Letter spacing': fields.letterSpacing,
    'Paragraph spacing': fields.paragraphSpacing,
    'Paragraph indent': fields.paragraphIndent,
    'Text case': fields.textCase,
    'Text decoration': fields.textDecoration,
    ...Object.fromEntries(
      LOGGED_BINDINGS.map(([field, name]) => [name, bound[field]]),
    ),
  };
}

function normalizeFontSizeReference(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const match = value.match(/^\{([^}]+)\}$/);
  if (!match) {
    return null;
  }

  return pathToFigmaName(match[1]);
}

function toLineHeight(value: unknown, fontSize: number): LineHeight {
  if (typeof value === 'string') {
    const lower = value.toLowerCase();
    if (lower === 'normal' || lower === 'auto') {
      return { unit: 'AUTO' };
    }

    if (lower.includes('%')) {
      const number = parseNumber(lower);
      return { unit: 'PERCENT', value: number === null ? 100 : number };
    }
  }

  const number = parseNumber(value);
  return { unit: 'PIXELS', value: number === null ? fontSize : number };
}

function toLetterSpacing(value: unknown): LetterSpacing {
  if (typeof value === 'string' && value.includes('%')) {
    const number = parseNumber(value);
    return { unit: 'PERCENT', value: number === null ? 0 : number };
  }

  const number = parseNumber(value);
  return { unit: 'PIXELS', value: number === null ? 0 : number };
}

function toTextCase(value: unknown): TextCase {
  if (typeof value !== 'string') {
    return 'ORIGINAL';
  }

  switch (value.toLowerCase()) {
    case 'uppercase':
      return 'UPPER';
    case 'lowercase':
      return 'LOWER';
    case 'capitalize':
      return 'TITLE';
    default:
      return 'ORIGINAL';
  }
}

function toTextDecoration(value: unknown): TextDecoration {
  if (typeof value !== 'string') {
    return 'NONE';
  }

  switch (value.toLowerCase()) {
    case 'underline':
      return 'UNDERLINE';
    case 'line-through':
      return 'STRIKETHROUGH';
    default:
      return 'NONE';
  }
}
