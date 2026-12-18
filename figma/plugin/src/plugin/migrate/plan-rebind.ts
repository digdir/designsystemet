// Plans a rebind from the layers as read (layers.ts), without asking Figma: which paints get which variables, which
// modes are cleared, and the rows the preview counts. The order and the override rules are in rebind.ts.

import { describeValue } from '../engine/describe-value';
import { fingerprint } from '../engine/fingerprint';
import { describeVariable, refName } from './describe';
import type { LayerSnap, PaintSnap, VariableData } from './layers';
import { sourceLayerId } from './layers';
import type { LayerContext, PaintProperty, RebindRules } from './rebind';
import type { VariableRef } from './types';

/**
 * A paint to change: its position among the layer's (or the range's) paints as read, and its new variable or
 * `removed`. A layer that follows a changed one also lists the paints it gets from it, so applying can write its
 * whole list from the paints as read.
 */
export type PaintEdit = { index: number; to: string };

export type RebindOp =
  | {
      kind: 'rebind-paints';
      nodeId: string;
      property: 'fill' | 'stroke';
      /** The layer's paints when planned, in full (see `paintState`), to check they're unchanged when applying. */
      expect: string;
      paints: PaintEdit[];
    }
  | {
      kind: 'rebind-text';
      nodeId: string;
      expect: string;
      empty: boolean;
      /** Figma needs these loaded to change the text. */
      fonts: FontName[];
      ranges: Array<{ start: number; end: number; paints: PaintEdit[] }>;
    }
  | { kind: 'clear-mode'; nodeId: string; collectionId: string };

/** One layer's change, as the preview counts it. Swatch colors are looked up by variable ID once planned. */
export type RebindRow = {
  context: LayerContext;
  what: string;
  from: string;
  to: string;
  /** For a paint without a variable. */
  fromColor?: string;
  fromColorId?: string;
  toColorId?: string;
};

export type RebindPlan = {
  ops: RebindOp[];
  rows: RebindRow[];
  warnings: string[];
};

/** In `Follow.targets`, a paint the rules removed. */
export const REMOVED = 'removed';

/**
 * The changed layer that a layer in an instance follows. `targets` maps what each paint had (a variable ID or
 * `hex:<hex>`) to its new variable ID. `before` lists what each paint had, by position, as two paints can be changed
 * to the same variable. A following layer has the same paints in the same order.
 */
type Follow = { targets: Map<string, string>; before: string[] };

type ChangedLayer = Follow & { signature: string };

type PaintResult = {
  /** Its own changes, and the ones it gets from the layer it follows. */
  edits: PaintEdit[];
  rows: Omit<RebindRow, 'context'>[];
  targets: Map<string, string>;
  removed: number[];
};

// As Figma names them in the design panel.
const WHAT: Record<PaintProperty, string> = {
  fill: 'Fill',
  stroke: 'Stroke',
  text: 'Text',
};

/**
 * @param unavailableFonts Fonts that can't be loaded, as `family style`. Text in them is left out, with a warning.
 */
export async function planRebind(
  layers: LayerSnap[],
  variables: VariableData,
  rules: RebindRules,
  unavailableFonts: Set<string> = new Set(),
  pause: () => Promise<void> = async () => {},
): Promise<RebindPlan> {
  const ops: RebindOp[] = [];
  const rows: RebindRow[] = [];
  const warnings: string[] = [];
  const warn = (warning: string) => {
    if (!warnings.includes(warning)) warnings.push(warning);
  };
  const find = (ref: VariableRef) => variables.local.get(refName(ref));
  const resolve = (id: string) => variables.refs.get(id) ?? null;

  // The layers changed so far, by `<layer ID>|<property>`.
  const changedLayers = new Map<string, ChangedLayer>();

  // Applies the rules to paints. Null if nothing changes. A layer that follows a changed one is checked with the
  // variables it has, and only changed when its own rule gives something else, e.g. a Heading in Error summary.
  const rebindPaints = (
    paints: PaintSnap[],
    context: LayerContext,
    property: PaintProperty,
    follow?: Follow,
    /** Where these paints start among the layer's, for text with several ranges. */
    offset = 0,
  ): PaintResult | null => {
    const result: PaintResult = {
      edits: [],
      rows: [],
      targets: new Map(),
      removed: [],
    };
    // The paints this layer gets from the one it follows, by position.
    const followed = new Map<number, string>();
    const keep = (index: number, key: string | undefined) => {
      const target = key && follow?.targets.get(key);
      if (target) followed.set(index, target);
    };
    for (const [index, paint] of paints.entries()) {
      const currentId = paint.type === 'SOLID' ? paint.variableId : undefined;
      const id = (currentId && previousId(follow, offset + index)) || currentId;
      if (id?.startsWith('hex:')) {
        keep(index, id);
        continue;
      }
      if (paint.type === 'SOLID' && !id && rules.unboundPaint && paint.hex) {
        const { hex } = paint;
        if (follow?.targets.has(`hex:${hex}`)) {
          keep(index, `hex:${hex}`);
          continue;
        }
        const target = rules.unboundPaint({ ...context, property, hex });
        const replacement = target && find(target);
        if (target && !replacement) {
          warn(
            `${refName(target)} is missing, so layers using ${hex} were left as they are.`,
          );
        }
        if (target && replacement) {
          result.rows.push({
            what: WHAT[property],
            from: `${hex} (no variable)`,
            to: describeVariable(target),
            fromColor: describeValue({ ...paint.color, a: paint.opacity })
              ?.color,
            toColorId: replacement,
          });
          result.targets.set(`hex:${hex}`, replacement);
          result.edits.push({ index, to: replacement });
          continue;
        }
      }
      const variable = id ? resolve(id) : null;
      const current =
        currentId === id ? variable : currentId ? resolve(currentId) : null;
      const target = variable
        ? rules.paint({ ...context, property, variable })
        : null;
      const follows = id && follow?.targets.get(id);
      if (
        !id ||
        !variable ||
        !current ||
        !target ||
        (target !== 'remove' && sameRef(target, current)) ||
        (follows && follows === (target === 'remove' ? REMOVED : find(target)))
      ) {
        keep(index, id);
        continue;
      }
      if (target === 'remove') {
        result.targets.set(id, REMOVED);
        result.removed.push(offset + index);
        result.rows.push({
          what: WHAT[property],
          from: describeVariable(variable),
          to: 'removed',
          fromColorId: id,
        });
        result.edits.push({ index, to: REMOVED });
        continue;
      }
      const replacement = find(target);
      if (!replacement) {
        warn(
          `${refName(target)} is missing, so layers using ${refName(variable)} were left as they are.`,
        );
        keep(index, id);
        continue;
      }
      result.rows.push({
        what: WHAT[property],
        from: describeVariable(variable),
        to: describeVariable(target),
        fromColorId: id,
        toColorId: replacement,
      });
      result.targets.set(id, replacement);
      result.edits.push({ index, to: replacement });
    }
    if (result.edits.length === 0) return null;
    for (const [index, to] of followed) result.edits.push({ index, to });
    result.edits.sort((a, b) => a.index - b.index);
    return result;
  };

  const addRows = (context: LayerContext, paintRows: PaintResult['rows']) => {
    for (const row of paintRows) rows.push({ context, ...row });
  };

  // Rebinds a layer's fills (text colors for text) or strokes. Null if nothing changes.
  const rebindProperty = (
    layer: LayerSnap,
    property: 'fill' | 'stroke',
    follow?: Follow,
  ): Pick<PaintResult, 'targets' | 'removed'> | null => {
    const { context } = layer;
    if (property === 'stroke' || layer.type !== 'TEXT') {
      const paints = property === 'stroke' ? layer.strokes : layer.fills;
      if (!paints || paints === 'mixed') return null;
      const result = rebindPaints(paints, context, property, follow);
      if (!result) return null;
      ops.push({
        kind: 'rebind-paints',
        nodeId: layer.id,
        property,
        expect: paintState(layer, property),
        paints: result.edits,
      });
      addRows(context, result.rows);
      return result;
    }

    const text = layer.text;
    if (!text) return null;
    const ranges: Array<{ start: number; end: number; paints: PaintEdit[] }> =
      [];
    const textRows: PaintResult['rows'] = [];
    const targets = new Map<string, string>();
    const removed: number[] = [];
    let offset = 0;
    for (const segment of text.segments) {
      const result = rebindPaints(
        segment.paints,
        context,
        'text',
        follow,
        offset,
      );
      offset += segment.paints.length;
      if (!result) continue;
      ranges.push({
        start: segment.start,
        end: segment.end,
        paints: result.edits,
      });
      textRows.push(...result.rows);
      for (const [from, to] of result.targets) targets.set(from, to);
      removed.push(...result.removed);
    }
    if (ranges.length === 0) return null;
    // Text can only be changed with its fonts loaded.
    const missingFont = text.fonts
      .map((font) => `${font.family} ${font.style}`)
      .find((font) => unavailableFonts.has(font));
    if (missingFont) {
      warn(
        `Skipped text in ${context.component}, as the font ${missingFont} isn't available.`,
      );
      return null;
    }
    ops.push({
      kind: 'rebind-text',
      nodeId: layer.id,
      expect: paintState(layer, property),
      empty: text.empty,
      fonts: text.fonts,
      ranges,
    });
    addRows(context, textRows);
    return { targets, removed };
  };

  // The changed layer that a layer in an instance follows, unless it's overridden. Walks the sourceLayerId chain
  // back to the main component, as a layer in between may not change, e.g. text in Dialog's _Content instance
  // follows _Content's Paragraph, which follows Paragraph. An instance's own fills and strokes come from its main
  // component.
  const followedLayer = (
    layer: LayerSnap,
    property: 'fill' | 'stroke',
    signature: string,
  ): Follow | undefined => {
    const follows = (id: string) => {
      const changed = changedLayers.get(`${id}|${property}`);
      return changed?.signature === signature ? changed : undefined;
    };
    let changed: ChangedLayer | undefined;
    for (
      let source = sourceLayerId(layer.id);
      source !== null && !changed;
      source = sourceLayerId(source)
    ) {
      changed = follows(source);
    }
    if (!changed && layer.mainComponentId) {
      changed = follows(layer.mainComponentId);
    }
    if (!changed || layer.overridden[property]) return undefined;
    return changed;
  };

  const rebindLayer = (layer: LayerSnap) => {
    for (const property of ['fill', 'stroke'] as const) {
      const signature = paintSignature(layer, property);
      if (!signature) continue;
      const follow = followedLayer(layer, property, signature);
      const changed = rebindProperty(layer, property, follow);
      if (!changed) continue;
      changedLayers.set(`${layer.id}|${property}`, {
        signature,
        // What the layer it follows changed, and what it changed itself.
        targets: new Map([...(follow?.targets ?? []), ...changed.targets]),
        before: follow?.before ?? signature.split(','),
      });
    }
  };

  // A mode the rules clear. In an instance, only one set there, as an override: one it gets from the layer it comes
  // from is cleared there.
  const clearModes = (layer: LayerSnap) => {
    for (const mode of layer.modes) {
      if (
        layer.inInstance &&
        layer.sourceModes?.[mode.collectionId] === mode.modeId
      ) {
        continue;
      }
      if (
        !rules.clearMode?.({
          ...layer.context,
          collection: mode.collection,
          mode: mode.mode,
        })
      ) {
        continue;
      }
      // Figma shows a cleared mode as Auto: the layer follows the mode set around it.
      rows.push({
        context: layer.context,
        what: `${mode.collection} mode`,
        from: mode.mode,
        to: 'Auto',
      });
      ops.push({
        kind: 'clear-mode',
        nodeId: layer.id,
        collectionId: mode.collectionId,
      });
    }
  };

  // Main components first. Instances and the layers in them wait, as they follow their main components.
  const inInstances: LayerSnap[] = [];
  for (const layer of layers) {
    if (layer.inInstance || layer.type === 'INSTANCE') {
      inInstances.push(layer);
    } else {
      rebindLayer(layer);
    }
    if (rules.clearMode) clearModes(layer);
    await pause();
  }

  // Then instances, shallow ones first, so a layer comes after the one it follows, e.g. a layer in Dialog's _Header
  // instance after the same layer in _Header.
  const depth = (layer: LayerSnap) => layer.id.split(';').length;
  inInstances.sort((a, b) => depth(a) - depth(b));
  for (const layer of inInstances) {
    rebindLayer(layer);
    await pause();
  }

  return { ops, rows, warnings };
}

/**
 * A layer's fills (with text ranges, for text) or strokes as planned, in full: every paint as read, and each text
 * range's start and end. Applying writes the planned paints and ranges, so it checks the layer still has these, and
 * a change to the text, or to a paint's opacity or visibility, makes the plan out of date.
 */
export function paintState(
  layer: Pick<LayerSnap, 'fills' | 'strokes' | 'text'>,
  property: 'fill' | 'stroke',
): string {
  // A bound paint's color is its variable's, which an import may change before the plan is applied. The binding is
  // what counts, so the color is left out.
  const raw = (paints: PaintSnap[]) =>
    paints.map((paint) => {
      const read = paint.raw ?? paint;
      if (!paint.variableId || !('color' in read)) return read;
      const { color: _, ...rest } = read;
      return rest;
    });
  if (property === 'stroke') return fingerprint(raw(layer.strokes ?? []));
  return fingerprint({
    fills: Array.isArray(layer.fills)
      ? raw(layer.fills)
      : (layer.fills ?? null),
    text: layer.text
      ? {
          empty: layer.text.empty,
          segments: layer.text.segments.map(({ start, end, paints }) => ({
            start,
            end,
            paints: raw(paints),
          })),
        }
      : null,
  });
}

/**
 * The IDs of the variables a layer's fills or strokes are bound to, and the hex of solid paints without one, or ''
 * if it has neither. Two layers with the same signature have the same paints, as far as a migration can tell.
 */
export function paintSignature(
  layer: LayerSnap,
  property: 'fill' | 'stroke',
): string {
  let paints: PaintSnap[] = [];
  if (property === 'stroke') {
    paints = layer.strokes ?? [];
  } else if (layer.fills !== undefined) {
    paints =
      layer.fills !== 'mixed'
        ? layer.fills
        : layer.type === 'TEXT'
          ? (layer.text?.segments.flatMap((segment) => segment.paints) ?? [])
          : [];
  }
  const ids = paints.map((paint) =>
    paint.type === 'SOLID' ? (paint.variableId ?? paint.hex ?? '') : '',
  );
  return ids.some(Boolean) ? ids.join(',') : '';
}

/**
 * What a following layer's paint at `position` had: a variable ID, or `hex:<hex>` for a paint without one.
 * Undefined without a layer to follow.
 */
function previousId(follow: Follow | undefined, position: number) {
  const previous = follow?.before[position];
  if (!previous) return undefined;
  return previous.startsWith('#') ? `hex:${previous}` : previous;
}

const sameRef = (a: VariableRef, b: VariableRef): boolean =>
  a.collection === b.collection && a.name === b.name;
