// Rebinds the color variables on layers in UI kit components, following a migration's rules.
//
// Each layer's fills, strokes and text colors are passed to the rules, which name the variable to use instead,
// if any. Main components are changed first. A layer in an instance of a target component follows that change
// unless it's overridden, so only overrides are changed there. So does the instance's own fill and stroke, e.g.
// those of the _Header instance in Dialog. Layers in instances of other components, e.g. text from Typography in
// Dialog, are changed in place, which overrides them.

import { describeValue } from '../import/describe-value';
import { componentName, pageStamp, pageTitle } from '../stamps/stamps';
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
  /** The page the target component is on, as the migration names it, e.g. `Checkbox`. Rules use it. */
  page: string;
  /** The page's name in the preview, when the file's page is named differently, e.g. `Dialog (page ‘Modal’)`. */
  pageLabel?: string;
  component: string;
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
  /** The variable to bind a solid paint without one to, e.g. a hard-coded hex, or null to leave it. */
  unboundPaint?: (
    context: LayerContext & { property: PaintProperty; hex: string },
  ) => VariableRef | null;
  /** Whether to clear a layer's explicit mode for a collection, e.g. a mode that made it neutral. */
  clearMode?: (
    context: LayerContext & { collection: string; mode: string },
  ) => boolean;
  /** Layers to leave alone, with everything in them. */
  skip?: (node: SceneNode) => boolean;
};

type Root = {
  target: ComponentTarget;
  node: ComponentNode | ComponentSetNode;
  /** Set when the component was found on a page with another name than the migration's. */
  pageLabel?: string;
};

/**
 * The changed layer a layer in an instance follows: what its paints were changed to, by what they had before, and
 * what each paint had before the run, in order (see paintSignature). A following layer has the same paints in the
 * same order, so its paint at a position had what the changed layer's paint there had. By position, as two paints
 * can be changed to the same variable.
 */
type Follow = { targets: Map<string, string>; before: string[] };

/** A layer this run changed; see `changedLayers` in rebindComponents. */
type ChangedLayer = Follow & { signature: string };

/** What a layer's paints were changed to (see `changedLayers`), and the positions of the paints removed. */
type RebindResult = { targets: Map<string, string>; removed: number[] };

/** In `ChangedLayer.targets`, a paint the rules removed. */
const REMOVED = 'removed';

/**
 * A change to one paint: what it was bound to, and what it's bound to now (or `removed`), with their colors for a
 * swatch in the preview; see `ChangeColors`.
 */
type PaintChange = ChangeColors & {
  property: PaintProperty;
  from: string;
  to: string;
};

type ChangeColors = Pick<MigrationChange, 'fromColor' | 'toColor'>;

/** Rebinds the paints in the target components. In a dry run, only logs what would change. */
export async function rebindComponents(
  targets: ComponentTarget[],
  rules: RebindRules,
  context: MigrationContext,
): Promise<void> {
  const { dryRun, log, pause } = context;
  const variables = await createVariableIndex();
  const { roots, pages, withComponents } = await findComponents(targets, log);
  roots.push(
    ...(await findComponentsOnChosenPages(
      targets,
      context.pageIds ?? [],
      roots,
      log,
    )),
  );
  // The pages the user can choose to include: when one of the migration's pages wasn't found, e.g. because it
  // was renamed, the other pages with components on them. And the pages already chosen, so they stay ticked.
  const chosen = new Set(context.pageIds ?? []);
  const missingPage = (log.missingPages ?? []).length > 0;
  log.otherPages = figma.root.children
    .filter(
      (page) =>
        !pages.has(page) &&
        ((missingPage && withComponents.has(page)) || chosen.has(page.id)),
    )
    .map((page) => ({ id: page.id, name: pageTitle(page.name) }));
  const fonts = createFontLoader();
  const overrides = createOverrideIndex();
  const warn = createWarn(log);

  // The layers this run changed, by layer ID and property: their paints' signature after the change (before it,
  // in a dry run), and what each paint was changed to, by the ID of the variable it had before, or `hex:<hex>`
  // for a paint without one. A layer in an instance that isn't overridden follows the layer it comes from.
  const changedLayers = new Map<string, ChangedLayer>();

  // The paints with the rules applied, what changed, what each paint was changed to (see changedLayers), and the
  // positions of the paints removed, or null if nothing changed. A layer that follows a changed one is checked
  // with the variables it had before the run, and only changed when its own rule gives something else, e.g. a
  // Heading in Error summary.
  const rebindPaints = async (
    paints: readonly Paint[],
    layer: LayerContext,
    property: PaintProperty,
    follow?: Follow,
    /** Where these paints start among the layer's, for text with several segments. */
    offset = 0,
  ): Promise<
    (RebindResult & { paints: Paint[]; changes: PaintChange[] }) | null
  > => {
    const result: Paint[] = [];
    const changes: PaintChange[] = [];
    const targets = new Map<string, string>();
    const removed: number[] = [];
    for (const [index, paint] of paints.entries()) {
      const currentId =
        paint.type === 'SOLID' ? paint.boundVariables?.color?.id : undefined;
      // What the paint had before the run. After a change, a following layer has the new variable.
      const id = (currentId && previousId(follow, offset + index)) || currentId;
      if (id?.startsWith('hex:')) {
        result.push(paint);
        continue;
      }
      if (paint.type === 'SOLID' && !id && rules.unboundPaint) {
        const hex = toHex(paint.color);
        if (follow?.targets.has(`hex:${hex}`)) {
          result.push(paint);
          continue;
        }
        const target = rules.unboundPaint({ ...layer, property, hex });
        const replacement = target && variables.find(target);
        if (target && !replacement) {
          warn(
            `${refName(target)} is missing, so layers using ${hex} were left as they are.`,
          );
        }
        if (target && replacement) {
          changes.push({
            property,
            from: `${hex} (no variable)`,
            to: describeVariable(target),
            fromColor: describeValue({ ...paint.color, a: paint.opacity })
              ?.color,
            toColor: await variables.color(replacement.id),
          });
          targets.set(`hex:${hex}`, replacement.id);
          result.push(
            figma.variables.setBoundVariableForPaint(
              paint,
              'color',
              replacement,
            ),
          );
          continue;
        }
      }
      const variable = id ? await variables.resolve(id) : null;
      const current =
        currentId === id
          ? variable
          : currentId
            ? await variables.resolve(currentId)
            : null;
      const target = variable
        ? rules.paint({ ...layer, property, variable })
        : null;
      const followed = id && follow?.targets.get(id);
      if (
        !id ||
        !variable ||
        !current ||
        !target ||
        (target !== 'remove' && sameRef(target, current)) ||
        (followed &&
          followed ===
            (target === 'remove' ? REMOVED : variables.find(target)?.id))
      ) {
        result.push(paint);
        continue;
      }
      if (target === 'remove') {
        targets.set(id, REMOVED);
        removed.push(offset + index);
        changes.push({
          property,
          from: describeVariable(variable),
          to: 'removed',
          fromColor: await variables.color(id),
        });
        continue;
      }
      const replacement = variables.find(target);
      if (!replacement) {
        warn(
          `${refName(target)} is missing, so layers using ${refName(variable)} were left as they are.`,
        );
        result.push(paint);
        continue;
      }
      changes.push({
        property,
        from: describeVariable(variable),
        to: describeVariable(target),
        fromColor: await variables.color(id),
        toColor: await variables.color(replacement.id),
      });
      targets.set(id, replacement.id);
      result.push(
        figma.variables.setBoundVariableForPaint(
          paint as SolidPaint,
          'color',
          replacement,
        ),
      );
    }
    return changes.length > 0
      ? { paints: result, changes, targets, removed }
      : null;
  };

  const count = (layer: LayerContext, changes: PaintChange[]) => {
    for (const { property, from, to, ...colors } of changes) {
      countChange(log, layer, WHAT[property], from, to, colors);
    }
  };

  // Rebinds a layer's fills (text colors for text) or strokes, and counts the changes. Returns what each paint
  // was changed to (see changedLayers) and the paints removed, or null if nothing changed.
  const rebindProperty = async (
    node: SceneNode,
    layer: LayerContext,
    property: 'fill' | 'stroke',
    follow?: Follow,
  ): Promise<RebindResult | null> => {
    if (property === 'stroke') {
      if (!('strokes' in node)) return null;
      const strokes = await rebindPaints(node.strokes, layer, 'stroke', follow);
      if (!strokes) return null;
      if (!dryRun) node.strokes = strokes.paints;
      count(layer, strokes.changes);
      return strokes;
    }
    if (!('fills' in node)) return null;
    if (node.type !== 'TEXT') {
      if (node.fills === figma.mixed) return null;
      const fills = await rebindPaints(node.fills, layer, 'fill', follow);
      if (!fills) return null;
      if (!dryRun) node.fills = fills.paints;
      count(layer, fills.changes);
      return fills;
    }
    // Text can have different colors in different ranges. Empty text has no ranges, only its fills.
    const empty = node.characters.length === 0;
    const segments = empty
      ? node.fills === figma.mixed
        ? []
        : [{ start: 0, end: 0, fills: node.fills }]
      : node.getStyledTextSegments(['fills']);
    const updates: Array<{ start: number; end: number; paints: Paint[] }> = [];
    const changes: PaintChange[] = [];
    const targets = new Map<string, string>();
    const removed: number[] = [];
    let offset = 0;
    for (const segment of segments) {
      const fills = await rebindPaints(
        segment.fills,
        layer,
        'text',
        follow,
        offset,
      );
      offset += segment.fills.length;
      if (!fills) continue;
      updates.push({
        start: segment.start,
        end: segment.end,
        paints: fills.paints,
      });
      changes.push(...fills.changes);
      for (const [from, to] of fills.targets) targets.set(from, to);
      removed.push(...fills.removed);
    }
    if (updates.length === 0) return null;
    // Text can only be changed with its fonts loaded. Loading changes nothing, so a dry run checks it too.
    const missingFont = await fonts.load(node);
    if (missingFont) {
      warn(
        `Skipped text in ${layer.component}, as the font ${missingFont} isn't available.`,
      );
      return null;
    }
    if (!dryRun) {
      for (const { start, end, paints } of updates) {
        if (empty) node.fills = paints;
        else node.setRangeFills(start, end, paints);
      }
    }
    count(layer, changes);
    return { targets, removed };
  };

  const rebindLayer = async (node: SceneNode, layer: LayerContext) => {
    for (const property of ['fill', 'stroke'] as const) {
      const signature = paintSignature(node, property);
      if (!signature) continue;
      const follow = await followedLayer(node, property, signature);
      const changed = await rebindProperty(node, layer, property, follow);
      if (!changed) continue;
      // What each paint had before the run. A following layer has the paints the layer has after this run, so
      // after Apply, the removed ones are left out, and the paints after them move up.
      const before = follow?.before ?? signature.split(',');
      const removed = new Set(changed.removed);
      changedLayers.set(`${node.id}|${property}`, {
        signature: dryRun ? signature : paintSignature(node, property),
        // What the layer it follows changed, and what it changed itself.
        targets: new Map([...(follow?.targets ?? []), ...changed.targets]),
        before: dryRun
          ? before
          : before.filter((_, position) => !removed.has(position)),
      });
    }
  };

  // The changed layer a layer in an instance follows, if it isn't overridden: the one it comes from. Follows the
  // chain of layers back to the main component, as a layer in between may not have changed, e.g. text in
  // Dialog's instance of _Content, which follows _Content's Paragraph, which follows Paragraph. An instance's
  // own fills and strokes come from its main component.
  const followedLayer = async (
    node: SceneNode,
    property: 'fill' | 'stroke',
    signature: string,
  ): Promise<Follow | undefined> => {
    const follows = (id: string) => {
      const changed = changedLayers.get(`${id}|${property}`);
      return changed?.signature === signature ? changed : undefined;
    };
    let changed: ChangedLayer | undefined;
    for (
      let source = sourceLayerId(node.id);
      source !== null && !changed;
      source = sourceLayerId(source)
    ) {
      changed = follows(source);
    }
    if (!changed && node.type === 'INSTANCE') {
      const main = await node.getMainComponentAsync();
      changed = main ? follows(main.id) : undefined;
    }
    if (!changed || overrides.isOverridden(node, property)) return undefined;
    return changed;
  };

  const clearModes = async (node: SceneNode, layer: LayerContext) => {
    const modes = node.explicitVariableModes;
    for (const [collectionId, modeId] of Object.entries(modes)) {
      const collection =
        await figma.variables.getVariableCollectionByIdAsync(collectionId);
      const mode = collection?.modes.find((m) => m.modeId === modeId);
      if (!collection || !mode) continue;
      if (
        !rules.clearMode?.({
          ...layer,
          collection: collection.name,
          mode: mode.name,
        })
      )
        continue;
      // Figma shows a layer without its own mode as Auto. The layer then follows the mode set around it.
      countChange(log, layer, `${collection.name} mode`, mode.name, 'Auto');
      if (!dryRun) node.clearExplicitVariableModeForCollection(collection);
    }
  };

  // First the layers in the main components, collecting the layers in instances, and the instances, for
  // afterwards, as they follow their main components.
  const inInstances: Array<{ node: SceneNode; layer: LayerContext }> = [];
  const visitLayer = async (
    node: SceneNode,
    layer: LayerContext,
    inInstance: boolean,
  ) => {
    if (rules.skip?.(node)) return;
    if (inInstance || node.type === 'INSTANCE') {
      inInstances.push({ node, layer });
    } else {
      await rebindLayer(node, layer);
    }
    if (!inInstance && rules.clearMode) await clearModes(node, layer);
    if ('children' in node) {
      for (const child of node.children) {
        await visitLayer(
          child,
          { ...layer, path: `${layer.path}/${child.name}` },
          inInstance || node.type === 'INSTANCE',
        );
      }
    }
    await pause();
  };

  for (const { target, node, pageLabel } of roots) {
    const variants = node.type === 'COMPONENT_SET' ? node.children : [node];
    for (const variant of variants) {
      await visitLayer(
        variant,
        {
          page: target.page,
          ...(pageLabel && { pageLabel }),
          component: target.name.trim(),
          variant: node.type === 'COMPONENT_SET' ? variant.name : '',
          path: '',
        },
        false,
      );
    }
  }

  // Then the layers in instances. Shallow ones first, so a layer nested deeper is handled after the layer it
  // comes from, e.g. one in an instance of _Header in Dialog after the same layer in _Header itself.
  const depth = (node: SceneNode) => node.id.split(';').length;
  inInstances.sort((a, b) => depth(a.node) - depth(b.node));
  for (const { node, layer } of inInstances) {
    await rebindLayer(node, layer);
    await pause();
  }
}

/**
 * Finds the target components in the file, and warns about each one that isn't there.
 *
 * A page is found by its stamp (see stamps.ts), or else by its name. A page found neither way, e.g. one renamed
 * in a copy made before the UI kit was stamped, is looked for by its components; see `matchPagesByComponents`.
 * That loads the pages not found, which can be slow, so it's only done when a page is missing. On a page,
 * components are found by their stamp, or else by their name.
 *
 * Returns the components, and the pages they were looked for on.
 */
export async function findComponents(
  targets: ComponentTarget[],
  log: MigrationLog,
): Promise<{
  roots: Root[];
  pages: Set<PageNode>;
  /** The pages searched that have components on them. When a page is missing, that is every page. */
  withComponents: Set<PageNode>;
}> {
  const warn = createWarn(log);
  const pageNames = [...new Set(targets.map((target) => target.page))];

  // The components on each page searched, so no page is searched twice.
  const searched = new Map<PageNode, Array<ComponentNode | ComponentSetNode>>();
  const componentsOn = async (page: PageNode) => {
    let components = searched.get(page);
    if (!components) {
      await page.loadAsync();
      components = topLevelComponents(page);
      searched.set(page, components);
    }
    return components;
  };

  // The pages to search for each of the migration's pages, by stamp or name, see `pagesFor`.
  const found = new Map<string, Array<{ page: PageNode; label?: string }>>();
  const labelled = (pageName: string, page: PageNode) =>
    normalizePageName(page.name) === normalizePageName(pageName)
      ? { page }
      : { page, label: `${pageName} (page ‘${pageTitle(page.name)}’)` };
  for (const pageName of pageNames) {
    const pages = pagesFor(pageName);
    if (pages.length > 0) {
      found.set(
        pageName,
        pages.map((page) => labelled(pageName, page)),
      );
    }
  }

  // Then by their components, among the pages that weren't found. Only these are loaded for it.
  const missing = pageNames.filter((pageName) => !found.has(pageName));
  if (missing.length > 0) {
    const foundByName = new Set(
      [...found.values()].flat().map(({ page }) => page),
    );
    const candidates = figma.root.children.filter(
      (page) => !foundByName.has(page),
    );
    const names: Array<Set<string>> = [];
    for (const page of candidates) {
      const components = await componentsOn(page);
      names.push(new Set(components.map(componentName)));
    }
    const matches = matchPagesByComponents(targets, missing, names);
    for (const [pageName, indexes] of matches) {
      found.set(
        pageName,
        indexes.map((index) => labelled(pageName, candidates[index])),
      );
    }
  }

  const roots: Root[] = [];
  // A component on a page that matches several of the migration's pages is only changed once, by the first.
  const seen = new Set<string>();
  for (const pageName of pageNames) {
    const onPage = targets.filter((target) => target.page === pageName);
    const pages = found.get(pageName);
    if (!pages) {
      log.missingPages = [...(log.missingPages ?? []), pageName];
      warn(
        `No “${pageName}” page in this file (symbols in front of page names are ignored), so ${pageComponents(onPage)} updated. If you renamed the page, choose it under “Did you rename a UI kit page?”.`,
      );
      continue;
    }
    // A page found by its components, under another name, is named as the user named it.
    const where = pages.some(({ label }) => label)
      ? `on the ${pages.map(({ page }) => `“${pageTitle(page.name)}”`).join(' or ')} page (used as the “${pageName}” page)`
      : `on the “${pageName}” page`;
    for (const target of onPage) {
      const onPages: Array<{
        node: ComponentNode | ComponentSetNode;
        label?: string;
      }> = [];
      for (const { page, label } of pages) {
        for (const node of await componentsOn(page)) {
          onPages.push({ node, label });
        }
      }
      // By the exact name, or else without spaces and case, e.g. `Avatar Stack` for `Avatar stack`.
      const name = target.name.trim();
      const exact = onPages.filter(({ node }) => componentName(node) === name);
      const matches =
        exact.length > 0
          ? exact
          : onPages.filter(
              ({ node }) =>
                looseComponentName(componentName(node)) ===
                looseComponentName(name),
            );
      for (const { node, label } of matches) {
        if (seen.has(node.id)) continue;
        seen.add(node.id);
        roots.push({ target, node, ...(label && { pageLabel: label }) });
      }
      if (matches.length === 0) {
        warn(
          `No “${target.name.trim()}” component ${where}, so it wasn’t updated.`,
        );
      }
    }
  }
  return {
    roots,
    pages: new Set([...found.values()].flat().map(({ page }) => page)),
    withComponents: new Set(
      [...searched]
        .filter(([, nodes]) => nodes.length > 0)
        .map(([page]) => page),
    ),
  };
}

/**
 * The components on the pages the user chose that the migration didn't find itself. A component named like one
 * of the migration's components gets that component's rules, unless several of the migration's pages have one
 * with that name, like `_Header` in Dialog and Card. The rest get the rules without a page or a known component.
 */
async function findComponentsOnChosenPages(
  targets: ComponentTarget[],
  pageIds: string[],
  found: Root[],
  log: MigrationLog,
): Promise<Root[]> {
  if (pageIds.length === 0) return [];
  const warn = createWarn(log);
  const seen = new Set(found.map(({ node }) => node.id));
  const targetsByName = new Map<string, ComponentTarget[]>();
  for (const target of targets) {
    const name = looseComponentName(target.name);
    targetsByName.set(name, [...(targetsByName.get(name) ?? []), target]);
  }

  const roots: Root[] = [];
  for (const page of figma.root.children) {
    if (!pageIds.includes(page.id)) continue;
    await page.loadAsync();
    const title = pageTitle(page.name);
    const components = topLevelComponents(page);
    if (components.length === 0) {
      warn(`The “${title}” page has no components, so nothing changes there.`);
      continue;
    }
    for (const node of components) {
      if (seen.has(node.id)) continue;
      seen.add(node.id);
      const name = componentName(node);
      const known = targetsByName.get(looseComponentName(name)) ?? [];
      roots.push({
        target: known.length === 1 ? known[0] : { page: '', name },
        node,
        pageLabel: `${title} (page you chose)`,
      });
    }
  }
  return roots;
}

/**
 * The pages for one of a migration's pages: the ones stamped as it, or else the ones with its name that aren't
 * stamped as another page. Doesn't load the pages. Stamps and names are compared with `normalizePageName`.
 */
function pagesFor(pageName: string): PageNode[] {
  const name = normalizePageName(pageName);
  const stamped = figma.root.children.filter(
    (page) => normalizePageName(pageStamp(page)) === name,
  );
  return stamped.length > 0
    ? stamped
    : figma.root.children.filter(
        (page) => !pageStamp(page) && normalizePageName(page.name) === name,
      );
}

/**
 * Whether the file has any of these UI kit pages, by stamp or name. Doesn't load the pages, so pages that can
 * only be found by their components aren't counted.
 */
export function hasAnyPage(pageNames: string[]): boolean {
  return pageNames.some((pageName) => pagesFor(pageName).length > 0);
}

/** The component sets and the components that aren't variants on a page, which must be loaded. */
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

/**
 * For each of the migration's pages not found by stamp or name, the file's pages that hold its components, by
 * index in `pages` (the component names on each page). A page qualifies with at least half of the components
 * the migration lists for it, and at least two, including one no other page in the migration lists, so a shared
 * name like `_Header` can't match alone. One name isn't enough, as the user may have a component of their own
 * with it, e.g. `Divider`; the user can choose such a page instead. The page with the most wins; pages that tie,
 * e.g. a duplicate, are all used.
 */
export function matchPagesByComponents(
  targets: ComponentTarget[],
  pageNames: string[],
  pages: Array<Set<string>>,
): Map<string, number[]> {
  // Compared without spaces and case, as when components are looked for on a page.
  const namesByPage = new Map<string, Set<string>>();
  for (const { page, name } of targets) {
    const names = namesByPage.get(page) ?? new Set<string>();
    names.add(looseComponentName(name));
    namesByPage.set(page, names);
  }
  const looseNames = pages.map(
    (onPage) => new Set([...onPage].map(looseComponentName)),
  );
  const matches = new Map<string, number[]>();
  for (const pageName of pageNames) {
    const names = [...(namesByPage.get(pageName) ?? [])];
    const unique = names.filter((name) =>
      [...namesByPage].every(
        ([other, otherNames]) => other === pageName || !otherNames.has(name),
      ),
    );
    const needed = Math.max(2, Math.ceil(names.length / 2));
    let best = 0;
    let indexes: number[] = [];
    looseNames.forEach((onPage, index) => {
      const score = names.filter((name) => onPage.has(name)).length;
      if (score < needed || !unique.some((name) => onPage.has(name))) return;
      if (score > best) {
        best = score;
        indexes = [index];
      } else if (score === best) {
        indexes.push(index);
      }
    });
    if (indexes.length > 0) matches.set(pageName, indexes);
  }
  return matches;
}

/**
 * The components of a page that wasn't found, for a warning, with "weren't" or "wasn't": e.g. `its components
 * “Avatar” and “Badge” weren't`. The UI kit's internal helpers, whose names start with `.` or `_` and which Figma
 * doesn't publish, are counted instead of named, as users don't know them.
 */
export function pageComponents(targets: ComponentTarget[]): string {
  const names = targets.map((target) => `${target.name.trim()}`);
  const internal = names.filter((name) => /^[._]/.test(name)).length;
  const named = names
    .filter((name) => !/^[._]/.test(name))
    .map((name) => `“${name}”`);
  const verb = names.length === 1 ? 'wasn’t' : 'weren’t';
  if (named.length === 0) {
    return `its ${internal === 1 ? 'internal component' : `${internal} internal components`} ${verb}`;
  }
  const parts =
    internal > 0
      ? [
          ...named,
          internal === 1 ? 'an internal one' : `${internal} internal ones`,
        ]
      : named;
  const list =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `its ${names.length === 1 ? 'component' : 'components'} ${list} ${verb}`;
}

/**
 * A page name's letters and numbers, without case. The UI kit's page names start with symbols, e.g. `❖  Dialog`,
 * and people write them their own way in a copy, e.g. `🛑 Dialog`, or `AvatarStack` for `Avatar stack`.
 */
export function normalizePageName(name: string): string {
  return name.replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
}

/**
 * A component's name without spaces and case, e.g. `avatarstack` for `Avatar Stack`. Symbols are kept, as they
 * tell the UI kit's components apart, e.g. `_Header` and `Header`.
 */
export function looseComponentName(name: string): string {
  return name.replace(/\s+/g, '').toLowerCase();
}

/** Looks up variables by ID (local or from a library) and local variables by collection and name. */
export async function createVariableIndex() {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const collectionNames = new Map(collections.map((c) => [c.id, c.name]));
  const local = new Map<string, Variable>();
  for (const variable of await figma.variables.getLocalVariablesAsync()) {
    const collection = collectionNames.get(variable.variableCollectionId);
    if (collection)
      local.set(refName({ collection, name: variable.name }), variable);
  }

  const resolved = new Map<string, VariableRef | null>();
  const colors = new Map<string, string | undefined>();
  const defaultModes = new Map(collections.map((c) => [c.id, c.defaultModeId]));
  return {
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
     * A variable's color as CSS, for a swatch, with its aliases followed in each collection's default mode, e.g.
     * Light, and the first color for a variable in the Color collection. Undefined if it has none.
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

export const refName = (ref: VariableRef): string =>
  `${ref.collection}/${ref.name}`;

const sameRef = (a: VariableRef, b: VariableRef): boolean =>
  a.collection === b.collection && a.name === b.name;

// As Figma names them in the design panel.
const WHAT: Record<PaintProperty, string> = {
  fill: 'Fill',
  stroke: 'Stroke',
  text: 'Text',
};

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
  const { component } = layer;
  const key = [page, component, what, from, to].join('|');
  const change = log.changes.get(key) ?? {
    page,
    component,
    what,
    from,
    to,
    ...colors,
    count: 0,
  };
  change.count += 1;
  log.changes.set(key, change);
}

/**
 * A variable's name in a summary. Semantic colors are named by color and step (`neutral border-subtle`), and
 * variables in the Color collection, which follow the component's color, by step only (`border-muted`).
 */
export function describeVariable(ref: VariableRef): string {
  const semanticColor = /^color\/([^/]+)\/(.+)$/.exec(ref.name);
  if (ref.collection === 'Semantic' && semanticColor) {
    return `${semanticColor[1]} ${semanticColor[2]}`;
  }
  if (ref.collection === 'Color') return ref.name;
  return refName(ref);
}

function createWarn(log: MigrationLog): (warning: string) => void {
  return (warning) => {
    if (!log.warnings.includes(warning)) log.warnings.push(warning);
  };
}

/** A paint's color as hex, e.g. `#262626`. */
function toHex({ r, g, b }: RGB): string {
  return `#${[r, g, b]
    .map((channel) =>
      Math.round(channel * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/**
 * What a following layer's paint at `position` had before the run: a variable ID, or `hex:` and the hex of a paint
 * without a variable, which a rule bound. Undefined without a layer to follow.
 */
function previousId(follow: Follow | undefined, position: number) {
  const previous = follow?.before[position];
  if (!previous) return undefined;
  return previous.startsWith('#') ? `hex:${previous}` : previous;
}

/**
 * The IDs of the variables a layer's fills or strokes are bound to, and the hex of solid paints without one, or
 * '' if it has neither. Two layers with the same signature have the same paints, as far as a migration can tell.
 */
function paintSignature(node: SceneNode, property: 'fill' | 'stroke'): string {
  let paints: readonly Paint[] = [];
  if (property === 'stroke' && 'strokes' in node) {
    paints = node.strokes;
  } else if (property === 'fill' && 'fills' in node) {
    paints =
      node.fills !== figma.mixed
        ? node.fills
        : node.type === 'TEXT'
          ? node
              .getStyledTextSegments(['fills'])
              .flatMap((segment) => segment.fills)
          : [];
  }
  // Variable IDs, or the hex of a solid paint without one, which a rule can bind.
  const ids = paints.map((paint) =>
    paint.type === 'SOLID'
      ? (paint.boundVariables?.color?.id ?? toHex(paint.color))
      : '',
  );
  return ids.some(Boolean) ? ids.join(',') : '';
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

/** Whether a layer's fills or strokes were overridden in one of the instances it's in, or in itself, for an instance. */
function createOverrideIndex() {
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

function createFontLoader() {
  const loaded = new Set<string>();
  const missing = new Set<string>();
  /** Loads the fonts in a text layer. Returns the name of a font that can't be loaded, if any. */
  return {
    load: async (node: TextNode): Promise<string | null> => {
      // Empty text has its font, without a range.
      const fonts =
        node.characters.length > 0
          ? node.getRangeAllFontNames(0, node.characters.length)
          : node.fontName === figma.mixed
            ? []
            : [node.fontName];
      for (const font of fonts) {
        const key = `${font.family} ${font.style}`;
        if (missing.has(key)) return key;
        if (loaded.has(key)) continue;
        try {
          await figma.loadFontAsync(font);
          loaded.add(key);
        } catch {
          missing.add(key);
          return key;
        }
      }
      return null;
    },
  };
}
