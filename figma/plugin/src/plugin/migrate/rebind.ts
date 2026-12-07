// Rebinds the color variables on layers in UI kit components, following a migration's rules.
//
// The rules get each fill, stroke and text color, and name the variable to use instead, if any. Main components
// are changed first. Layers in instances of a target component follow them, so only overrides are changed there.
// That includes the instance's own fill and stroke, e.g. the _Header instance in Dialog. Layers in instances of
// other components, e.g. text from Typography in Dialog, are changed in place, which overrides them.

import { fingerprint } from '../engine/fingerprint';
import type { Decisions } from '../engine/questions';
import { StaleError } from '../engine/stale';
import { describeValue } from '../import/describe-value';
import { componentName, pageStamp } from '../stamps/stamps';
import { describeVariable, refName } from './describe';
import {
  type ComponentInfo,
  findTargets,
  looksLikeUiKitCopy,
  type PageInfo,
  pagesFor,
} from './find';
import {
  type LayerSnap,
  type PaintSnap,
  readLayers,
  readPaints as readPaintsOf,
  sourceLayerId,
} from './layers';
import {
  type PaintEdit,
  paintSignature,
  planRebind,
  REMOVED,
  type RebindPlan,
} from './plan-rebind';
import { colorSchemeModes, type VariableSource } from './planned-variables';
import type {
  MigrationChange,
  MigrationContext,
  MigrationLog,
  VariableRef,
} from './types';

/** A component or component set in the UI kit, by its page and name. */
export type ComponentTarget = {
  page: string;
  name: string;
};

/** Where a layer is: the target component, the variant it's in, and its path below the variant. */
export type LayerContext = {
  /** The component's page, as the migration names it, e.g. `Checkbox`. */
  page: string;
  /** The page's name in the preview, when it differs, e.g. `Dialog (page ‘Modal’)`. */
  pageLabel?: string;
  component: string;
  /** The ID of the component or component set in the file, to show it there. */
  componentId?: string;
  /** The variant's name, e.g. `state=read-only`, or '' for a component that isn't a set. */
  variant: string;
  /** The names of the layers from the variant down, e.g. `/field/prefix/text`. '' for the variant itself. */
  path: string;
};

export type PaintProperty = 'fill' | 'stroke' | 'text';

export type PaintContext = LayerContext & {
  property: PaintProperty;
  /** The variable the paint is bound to. */
  variable: VariableRef;
};

/** The variable a paint should use instead, `'remove'` to remove the paint, or null to leave it. */
export type PaintTarget = VariableRef | 'remove' | null;

export type RebindRules = {
  paint: (context: PaintContext) => PaintTarget;
  /** For a solid paint without a variable (a hard-coded hex): the variable to bind, or null to leave it. */
  unboundPaint?: (
    context: LayerContext & { property: PaintProperty; hex: string },
  ) => VariableRef | null;
  /** Whether to clear a layer's explicit mode for a collection, e.g. a mode that made it neutral. */
  clearMode?: (
    context: LayerContext & { collection: string; mode: string },
  ) => boolean;
  /** Layers to leave alone, with everything in them. */
  skip?: (layer: { type: string; name: string }) => boolean;
};

type Root = {
  target: ComponentTarget;
  node: ComponentNode | ComponentSetNode;
  /** See `LayerContext.pageLabel`. */
  pageLabel?: string;
};

type ChangeColors = Pick<MigrationChange, 'fromColor' | 'toColor'>;

/** A rebind planned in a preview, kept to apply later, e.g. after an import that adds the variables it uses. */
export type PreparedRebind = {
  plan: RebindPlan;
  layers: LayerSnap[];
  nodes: Map<string, SceneNode>;
};

/** Rebinds the paints in the target components. In a dry run, only logs what would change. */
export async function rebindComponents(
  targets: ComponentTarget[],
  rules: RebindRules,
  context: MigrationContext,
): Promise<void> {
  const { log } = context;
  const variables = context.variables ?? (await createVariableIndex());
  const { roots } = await findComponents(targets, log, context.decisions);
  await rebindFromPlan(roots, rules, variables, context);
}

/**
 * Reads the layers into data, plans the changes from them, and applies the plan, or in a preview only lists it. The
 * preview and the changes come from the same plan, so they can't differ. Text is planned first as if every font
 * loads; fonts that don't are then left out, and the plan made again.
 */
async function rebindFromPlan(
  roots: Root[],
  rules: RebindRules,
  variables: VariableSource,
  {
    dryRun,
    log,
    pause,
    expect,
    beforeWrite,
    afterWrite,
    onPrepared,
  }: MigrationContext,
): Promise<void> {
  const {
    layers,
    variables: data,
    nodes,
  } = await readLayers(
    roots.map(({ target, node, pageLabel }) => ({
      node,
      page: target.page,
      ...(pageLabel && { pageLabel }),
      component: target.name.trim(),
    })),
    rules,
    variables,
    pause,
  );

  const loaded = new Set<string>();
  const missing = new Set<string>();
  let plan = await planRebind(layers, data, rules, missing, pause);
  for (;;) {
    let found = false;
    for (const op of plan.ops) {
      if (op.kind !== 'rebind-text') continue;
      for (const font of op.fonts) {
        const key = `${font.family} ${font.style}`;
        if (loaded.has(key)) continue;
        try {
          await figma.loadFontAsync(font);
          loaded.add(key);
        } catch {
          missing.add(key);
          found = true;
          break;
        }
      }
    }
    if (!found) break;
    plan = await planRebind(layers, data, rules, new Set(missing), pause);
  }

  // What was previewed is what's applied: a plan that differs means the file has changed since.
  log.fingerprint = fingerprint(plan.ops);
  if (!dryRun && expect !== undefined && expect !== log.fingerprint) {
    throw new StaleError();
  }

  const warn = createWarn(log);
  for (const warning of plan.warnings) warn(warning);
  for (const row of plan.rows) {
    countChange(log, row.context, row.what, row.from, row.to, {
      fromColor:
        row.fromColor ??
        (row.fromColorId ? await variables.color(row.fromColorId) : undefined),
      toColor: row.toColorId ? await variables.color(row.toColorId) : undefined,
    });
  }

  if (dryRun) {
    onPrepared?.({ plan, layers, nodes });
  } else if (plan.ops.length > 0) {
    await beforeWrite?.();
    const index =
      'byId' in variables
        ? (variables as VariableIndex)
        : await createVariableIndex();
    await applyPreparedRebind({ plan, layers, nodes }, index.byId);
    afterWrite?.();
  }
}

/**
 * Makes the changes of a planned rebind. Everything async is done first: the changes are made in one go, with no
 * pause, so Figma keeps them as one undo step. Pausing to let Figma redraw split them into many.
 *
 * @param variableOf The variable to bind for an ID in the plan; for a planned ID, the variable created for it.
 */
export async function applyPreparedRebind(
  { plan, layers, nodes }: PreparedRebind,
  variableOf: (id: string) => Variable | undefined,
): Promise<void> {
  const collections = new Map<string, VariableCollection>();
  for (const op of plan.ops) {
    if (op.kind !== 'clear-mode' || collections.has(op.collectionId)) {
      continue;
    }
    const collection = await figma.variables.getVariableCollectionByIdAsync(
      op.collectionId,
    );
    if (collection) collections.set(op.collectionId, collection);
  }
  applyRebind(plan, layers, nodes, variableOf, collections);
}

/** The IDs of the variables a planned rebind binds, e.g. to look them up before applying it. */
export function variablesBound({ plan }: PreparedRebind): string[] {
  return [
    ...new Set(
      plan.ops.flatMap((op) =>
        (op.kind === 'rebind-paints'
          ? op.paints
          : op.kind === 'rebind-text'
            ? op.ranges.flatMap((range) => range.paints)
            : []
        )
          .map((edit) => edit.to)
          .filter((to) => to !== REMOVED),
      ),
    ),
  ];
}

/**
 * Whether every layer a planned rebind changes still has the paints it had when planned, so the plan can be applied
 * as it is.
 */
export function isPreparedCurrent({ plan, nodes }: PreparedRebind): boolean {
  return plan.ops.every((op) => {
    if (op.kind === 'clear-mode') return true;
    const node = nodes.get(op.nodeId);
    if (!node || node.removed) return false;
    const property = op.kind === 'rebind-paints' ? op.property : 'fill';
    return (
      paintSignature(
        { type: node.type, ...readPaintsOf(node) } as LayerSnap,
        property,
      ) === op.expect
    );
  });
}

/**
 * Makes the plan's changes. Each changed layer gets its whole list of paints, from the paints it had when read with
 * the plan's changes, so a layer that follows a changed one also gets the paints it follows written. The fonts of
 * changed text are loaded when planning.
 */
function applyRebind(
  plan: RebindPlan,
  layers: LayerSnap[],
  nodes: Map<string, SceneNode>,
  variableOf: (id: string) => Variable | undefined,
  /** The collections whose modes are cleared, by ID. */
  collections: Map<string, VariableCollection>,
): void {
  const byId = new Map(layers.map((layer) => [layer.id, layer]));
  const paintsFor = (snaps: PaintSnap[], edits: PaintEdit[]): Paint[] => {
    const to = new Map(edits.map(({ index, to }) => [index, to]));
    return snaps.flatMap((snap, index) => {
      if (!snap.raw) throw new Error('A paint wasn’t read');
      const target = to.get(index);
      if (target === undefined) return [snap.raw];
      if (target === REMOVED) return [];
      const variable = variableOf(target);
      if (!variable) throw new Error(`Variable ${target} not found`);
      return [
        figma.variables.setBoundVariableForPaint(
          snap.raw as SolidPaint,
          'color',
          variable,
        ),
      ];
    });
  };

  for (const op of plan.ops) {
    const node = nodes.get(op.nodeId);
    const layer = byId.get(op.nodeId);
    if (!node || !layer) throw new Error(`Layer ${op.nodeId} not found`);
    switch (op.kind) {
      case 'rebind-paints': {
        const snaps = op.property === 'stroke' ? layer.strokes : layer.fills;
        if (!Array.isArray(snaps)) break;
        const paints = paintsFor(snaps, op.paints);
        if (op.property === 'stroke' && 'strokes' in node) {
          node.strokes = paints;
        } else if (op.property === 'fill' && 'fills' in node) {
          node.fills = paints;
        }
        break;
      }
      case 'rebind-text': {
        if (node.type !== 'TEXT') break;
        for (const range of op.ranges) {
          const segment = layer.text?.segments.find(
            ({ start, end }) => start === range.start && end === range.end,
          );
          if (!segment) continue;
          const paints = paintsFor(segment.paints, range.paints);
          if (op.empty) node.fills = paints;
          else node.setRangeFills(range.start, range.end, paints);
        }
        break;
      }
      case 'clear-mode': {
        const collection = collections.get(op.collectionId);
        if (collection) node.clearExplicitVariableModeForCollection(collection);
        break;
      }
    }
  }
}

/**
 * Finds the target components in the file, and warns about each one that isn't there. See find.ts. Pages are only
 * loaded when their components are needed: the pages found, and when a page is missing, the other pages, to find it
 * by its components.
 */
export async function findComponents(
  targets: ComponentTarget[],
  log: MigrationLog,
  decisions: Decisions = {},
): Promise<{ roots: Root[] }> {
  const pageNodes = figma.root.children;
  const pages = readPages();
  const nodes = new Map<string, ComponentNode | ComponentSetNode>();
  const components = new Map<string, ComponentInfo[]>();
  const input = { targets, pages, components, decisions };
  let result = findTargets(input);
  while (result.needs.length > 0) {
    for (const key of result.needs) {
      const page = pageNodes[pages.findIndex((item) => item.key === key)];
      await page.loadAsync();
      const onPage = topLevelComponents(page);
      for (const node of onPage)
        if (!nodes.has(node.id)) nodes.set(node.id, node);
      components.set(
        key,
        onPage.map((node) => ({ id: node.id, name: componentName(node) })),
      );
    }
    result = findTargets(input);
  }

  const warn = createWarn(log);
  for (const warning of result.warnings) warn(warning);
  if (result.missingPages.length > 0) log.missingPages = result.missingPages;
  log.questions = result.questions;
  return {
    roots: result.roots.flatMap(({ target, componentId, pageLabel }) => {
      const node = nodes.get(componentId);
      return node ? [{ target, node, ...(pageLabel && { pageLabel }) }] : [];
    }),
  };
}

/** The file's pages, without loading them. A page without an ID is known by its position. */
function readPages(): PageInfo[] {
  return figma.root.children.map((page, index) => ({
    key: page.id ?? `#${index}`,
    name: page.name,
    stamp: pageStamp(page),
  }));
}

/**
 * Whether the file has any of these UI kit pages, by stamp or name. Doesn't load the pages, so pages that can
 * only be found by their components aren't counted.
 */
export function hasAnyPage(pageNames: string[]): boolean {
  const pages = readPages();
  return pageNames.some((pageName) => pagesFor(pageName, pages).length > 0);
}

/** Whether the file looks like a copy of the UI kit; see `looksLikeUiKitCopy`. Doesn't load the pages. */
export function isUiKitCopy(pageNames: string[]): boolean {
  return looksLikeUiKitCopy(pageNames, readPages());
}

/** A page's component sets, and its components that aren't variants. The page must be loaded. */
function topLevelComponents(
  page: PageNode,
): Array<ComponentNode | ComponentSetNode> {
  return page
    .findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] })
    .filter(
      (node) =>
        node.type === 'COMPONENT_SET' || node.parent?.type !== 'COMPONENT_SET',
    );
}

export type VariableIndex = Awaited<ReturnType<typeof createVariableIndex>>;

export async function createVariableIndex() {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const collectionNames = new Map(collections.map((c) => [c.id, c.name]));
  const local = new Map<string, Variable>();
  for (const variable of await figma.variables.getLocalVariablesAsync()) {
    const collection = collectionNames.get(variable.variableCollectionId);
    if (collection)
      local.set(refName({ collection, name: variable.name }), variable);
  }

  const localIds = new Map(
    [...local].map(([name, variable]) => [name, variable.id]),
  );
  const resolved = new Map<string, VariableRef | null>();
  const colors = new Map<string, string | undefined>();
  const defaultModes = new Map(collections.map((c) => [c.id, c.defaultModeId]));
  const byId = new Map(
    [...local.values()].map((variable) => [variable.id, variable]),
  );
  return {
    /** The file's own variables' IDs, by `refName`. */
    local: localIds,
    colorSchemes: colorSchemeModes(collections),
    /** One of the file's own variables, by ID. */
    byId: (id: string): Variable | undefined => byId.get(id),
    find: (ref: VariableRef): Variable | undefined => local.get(refName(ref)),
    resolve: async (id: string): Promise<VariableRef | null> => {
      if (!resolved.has(id)) {
        const variable = await figma.variables.getVariableByIdAsync(id);
        const collection =
          variable &&
          (collectionNames.get(variable.variableCollectionId) ??
            (
              await figma.variables.getVariableCollectionByIdAsync(
                variable.variableCollectionId,
              )
            )?.name);
        resolved.set(
          id,
          variable && collection ? { collection, name: variable.name } : null,
        );
      }
      return resolved.get(id) ?? null;
    },
    /**
     * A variable's color as CSS, for a swatch. Aliases are followed in each collection's default mode, e.g. Light,
     * or the first color in the Color collection. Undefined if it has none.
     */
    color: async (id: string): Promise<string | undefined> => {
      if (!colors.has(id)) {
        let color: string | undefined;
        const seen = new Set<string>();
        for (let next: string | undefined = id; next && !seen.has(next); ) {
          seen.add(next);
          const variable = await figma.variables.getVariableByIdAsync(next);
          const modeId =
            variable &&
            (defaultModes.get(variable.variableCollectionId) ??
              (
                await figma.variables.getVariableCollectionByIdAsync(
                  variable.variableCollectionId,
                )
              )?.defaultModeId);
          const value = modeId ? variable?.valuesByMode[modeId] : undefined;
          next = isAlias(value) ? value.id : undefined;
          if (!next) color = describeValue(value)?.color;
        }
        colors.set(id, color);
      }
      return colors.get(id);
    },
  };
}

const isAlias = (value: unknown): value is VariableAlias =>
  typeof value === 'object' &&
  value !== null &&
  (value as VariableAlias).type === 'VARIABLE_ALIAS';

/** Counts one more layer with this change, in the layer's component, on the page that holds it. */
function countChange(
  log: MigrationLog,
  layer: LayerContext,
  what: string,
  from: string,
  to: string,
  colors: ChangeColors = {},
): void {
  const page = layer.pageLabel ?? layer.page;
  const { component, componentId } = layer;
  const key = [page, component, what, from, to].join('|');
  const change = log.changes.get(key) ?? {
    page,
    component,
    ...(componentId && { componentId }),
    what,
    from,
    to,
    ...colors,
    count: 0,
  };
  change.count += 1;
  log.changes.set(key, change);
}

function createWarn(log: MigrationLog): (warning: string) => void {
  return (warning) => {
    if (!log.warnings.includes(warning)) log.warnings.push(warning);
  };
}

export {
  looseComponentName,
  matchPagesByComponents,
  normalizePageName,
  pageComponents,
} from './find';
export { describeVariable, refName, sourceLayerId };
