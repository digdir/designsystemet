// Reads the layers of the components a migration changes into plain data, so the update can be planned without
// asking Figma again (see plan-rebind.ts). Only reads: nothing in the file changes.

import type { LayerContext, RebindRules } from './rebind';
import type { VariableRef } from './types';

/** A fill or stroke, as far as a migration needs it. */
export type PaintSnap = {
  type: Paint['type'];
  /** The paint as read, to write back with changes. */
  raw?: Paint;
  /** For a solid paint: the variable it's bound to. */
  variableId?: string;
  /** For a solid paint: its color as hex, e.g. `#262626`. */
  hex?: string;
  /** For the swatch of a solid paint without a variable. */
  color?: RGB;
  opacity?: number;
};

export type TextSnap = {
  /** Empty text has no ranges, only its fills. */
  empty: boolean;
  /** The text's ranges with their own fills, or one range for empty text. */
  segments: Array<{ start: number; end: number; paints: PaintSnap[] }>;
  /** Every font in the text, as Figma needs them loaded to change it. */
  fonts: FontName[];
};

export type LayerMode = {
  collectionId: string;
  collection: string;
  modeId: string;
  mode: string;
};

export type LayerSnap = {
  id: string;
  name: string;
  type: SceneNode['type'];
  context: LayerContext;
  /** In an instance, so it follows the instance's main component, unless it's overridden. */
  inInstance: boolean;
  /** For an instance: its main component's ID. */
  mainComponentId?: string | null;
  /** Not set for a layer without fills. `mixed` for different fills in different ranges. */
  fills?: PaintSnap[] | 'mixed';
  strokes?: PaintSnap[];
  text?: TextSnap;
  /** Whether its fills or strokes are overridden in an instance it's in. */
  overridden: { fill: boolean; stroke: boolean };
  /** Its explicit variable modes. Only read when the rules can clear modes. */
  modes: LayerMode[];
  /**
   * For a layer in an instance with explicit modes: the explicit modes of the layer it comes from, by collection ID.
   * A mode that differs was set on this layer, as an override.
   */
  sourceModes?: Record<string, string>;
};

/** The variables a migration's layers use, as plain data. */
export type VariableData = {
  /** What each variable a paint is bound to is called, by ID, also from a library. Null if Figma can't find it. */
  refs: Map<string, VariableRef | null>;
  /** The file's own variables' IDs, by `refName`. */
  local: Map<string, string>;
};

/** A component to read, with what the preview calls it. */
export type RootToRead = {
  node: ComponentNode | ComponentSetNode;
  page: string;
  pageLabel?: string;
  component: string;
};

type VariableResolver = {
  resolve: (id: string) => Promise<VariableRef | null>;
  local: Map<string, string>;
};

/**
 * The layers of each component, in the order they're visited: a component set's variants, each with its layers
 * depth first. Layers the rules skip are left out, with everything in them.
 */
export async function readLayers(
  roots: RootToRead[],
  rules: Pick<RebindRules, 'skip' | 'clearMode'>,
  variables: VariableResolver,
  pause: () => Promise<void>,
): Promise<{
  layers: LayerSnap[];
  variables: VariableData;
  /** The layers read, by ID, to apply a plan to. */
  nodes: Map<string, SceneNode>;
}> {
  const layers: LayerSnap[] = [];
  const nodes = new Map<string, SceneNode>();
  const overrides = createOverrideIndex();
  const collections = new Map<string, VariableCollection | null>();
  const collectionOf = async (id: string) => {
    if (!collections.has(id)) {
      collections.set(
        id,
        await figma.variables.getVariableCollectionByIdAsync(id),
      );
    }
    return collections.get(id) ?? null;
  };

  const readModes = async (node: SceneNode): Promise<LayerMode[]> => {
    const modes: LayerMode[] = [];
    for (const [collectionId, modeId] of Object.entries(
      node.explicitVariableModes,
    )) {
      const collection = await collectionOf(collectionId);
      const mode = collection?.modes.find((item) => item.modeId === modeId);
      if (!collection || !mode) continue;
      modes.push({
        collectionId,
        collection: collection.name,
        modeId,
        mode: mode.name,
      });
    }
    return modes;
  };

  const visit = async (
    node: SceneNode,
    context: LayerContext,
    inInstance: boolean,
  ): Promise<void> => {
    if (rules.skip?.(node)) return;
    nodes.set(node.id, node);
    const modes = rules.clearMode ? await readModes(node) : [];
    const source = inInstance ? sourceLayerId(node.id) : null;
    let sourceModes: Record<string, string> | undefined;
    if (source && modes.length > 0) {
      const sourceNode = await figma.getNodeByIdAsync(source);
      sourceModes =
        sourceNode && 'explicitVariableModes' in sourceNode
          ? { ...sourceNode.explicitVariableModes }
          : {};
    }
    layers.push({
      id: node.id,
      name: node.name,
      type: node.type,
      context,
      inInstance,
      ...(node.type === 'INSTANCE' && {
        mainComponentId: (await node.getMainComponentAsync())?.id ?? null,
      }),
      ...readPaints(node),
      overridden: {
        fill: overrides.isOverridden(node, 'fill'),
        stroke: overrides.isOverridden(node, 'stroke'),
      },
      modes,
      ...(sourceModes && { sourceModes }),
    });
    if ('children' in node) {
      for (const child of node.children) {
        await visit(
          child,
          { ...context, path: `${context.path}/${child.name}` },
          inInstance || node.type === 'INSTANCE',
        );
      }
    }
    await pause();
  };

  for (const root of roots) {
    const { node } = root;
    const variants = node.type === 'COMPONENT_SET' ? node.children : [node];
    for (const variant of variants) {
      await visit(
        variant,
        {
          page: root.page,
          ...(root.pageLabel && { pageLabel: root.pageLabel }),
          component: root.component,
          componentId: node.id,
          variant: node.type === 'COMPONENT_SET' ? variant.name : '',
          path: '',
        },
        false,
      );
    }
  }

  // What each variable a paint is bound to is called.
  const refs = new Map<string, VariableRef | null>();
  for (const layer of layers) {
    for (const paint of allPaints(layer)) {
      if (paint.variableId && !refs.has(paint.variableId)) {
        refs.set(paint.variableId, await variables.resolve(paint.variableId));
      }
    }
  }
  return { layers, variables: { refs, local: variables.local }, nodes };
}

/** A layer's fills, strokes and text ranges, as a plan reads them. */
export function readPaints(
  node: SceneNode,
): Pick<LayerSnap, 'fills' | 'strokes' | 'text'> {
  const result: Pick<LayerSnap, 'fills' | 'strokes' | 'text'> = {};
  if ('strokes' in node) result.strokes = node.strokes.map(readPaint);
  if (!('fills' in node)) return result;
  result.fills =
    node.fills === figma.mixed ? 'mixed' : node.fills.map(readPaint);
  if (node.type === 'TEXT') {
    // Text can have different colors in different ranges. Empty text has no ranges, only its fills.
    const empty = node.characters.length === 0;
    result.text = {
      empty,
      segments: empty
        ? node.fills === figma.mixed
          ? []
          : [{ start: 0, end: 0, paints: node.fills.map(readPaint) }]
        : node
            .getStyledTextSegments(['fills'])
            .map(({ start, end, fills }) => ({
              start,
              end,
              paints: fills.map(readPaint),
            })),
      fonts: empty
        ? node.fontName === figma.mixed
          ? []
          : [node.fontName]
        : node.getRangeAllFontNames(0, node.characters.length),
    };
  }
  return result;
}

function readPaint(paint: Paint): PaintSnap {
  if (paint.type !== 'SOLID') return { type: paint.type, raw: paint };
  return {
    type: 'SOLID',
    raw: paint,
    ...(paint.boundVariables?.color?.id && {
      variableId: paint.boundVariables.color.id,
    }),
    hex: toHex(paint.color),
    color: { ...paint.color },
    ...(paint.opacity !== undefined && { opacity: paint.opacity }),
  };
}

/** Every paint of a layer: fills, strokes, and the fills of each text range. */
export function allPaints(layer: LayerSnap): PaintSnap[] {
  return [
    ...(Array.isArray(layer.fills) ? layer.fills : []),
    ...(layer.strokes ?? []),
    ...(layer.text?.segments.flatMap((segment) => segment.paints) ?? []),
  ];
}

/** A paint's color as hex, e.g. `#262626`. */
export function toHex({ r, g, b }: RGB): string {
  return `#${[r, g, b]
    .map((channel) =>
      Math.round(channel * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/**
 * The ID of the layer a layer in an instance comes from, one level down: the same layer in the instance's main
 * component. `I1:2;3:4` comes from `3:4`, and `I1:2;3:4;5:6` from `I3:4;5:6`. Null for a layer not in an instance.
 */
export function sourceLayerId(id: string): string | null {
  if (!id.startsWith('I')) return null;
  const parts = id.slice(1).split(';');
  if (parts.length < 2) return null;
  return parts.length === 2 ? parts[1] : `I${parts.slice(1).join(';')}`;
}

/**
 * Whether a layer's fills or strokes are overridden in an instance it's in. An instance's overrides include its own
 * fields, so an instance checks itself too.
 */
export function createOverrideIndex() {
  const byInstance = new Map<string, Map<string, Set<string>>>();
  const fieldsOf = (instance: InstanceNode) => {
    let fields = byInstance.get(instance.id);
    if (!fields) {
      fields = new Map(
        (instance.overrides ?? []).map(({ id, overriddenFields }) => [
          id,
          new Set<string>(overriddenFields),
        ]),
      );
      byInstance.set(instance.id, fields);
    }
    return fields;
  };
  return {
    isOverridden: (node: SceneNode, property: 'fill' | 'stroke'): boolean => {
      const field = property === 'fill' ? 'fills' : 'strokes';
      for (
        let parent: BaseNode | null =
          node.type === 'INSTANCE' ? node : node.parent;
        parent;
        parent = parent.parent
      ) {
        if (
          parent.type === 'INSTANCE' &&
          fieldsOf(parent).get(node.id)?.has(field)
        ) {
          return true;
        }
      }
      return false;
    },
  };
}
