// A mode moved to put the config's first mode first is removed and added again (see `VariablePlan.moved`), so it
// gets a new ID. Layers set to it are set to the new mode, so they keep their color. They're found before anything
// changes, as the old mode is gone afterwards. Only when a mode moves, as finding them loads every page.
//
// Files that use this file as a library can't be changed from here: there, layers set to a moved color switch to
// the first color until they're set again.

import type { Pause } from '../engine/pause';
import { sourceLayerId } from '../migrate/layers';
import type { ImportLog } from './log';
import type { MovedMode } from './variables/variable-plan';

/** A layer, or page, set to a mode that moves. */
export type LayerMode = {
  nodeId: string;
  collectionId: string;
  /** The planned ID of the new mode. */
  to: string;
};

/** Finds the layers and pages set to the modes that move. Loads every page. */
export async function readLayerModes(
  moved: MovedMode[],
  pause: Pause,
): Promise<LayerMode[]> {
  if (moved.length === 0) return [];
  const targets = new Map<string, Map<string, string>>();
  for (const { collectionId, from, to } of moved) {
    const forCollection = targets.get(collectionId) ?? new Map();
    forCollection.set(from, to);
    targets.set(collectionId, forCollection);
  }
  const matches = (node: BaseNode) =>
    'explicitVariableModes' in node
      ? Object.entries(node.explicitVariableModes).flatMap(
          ([collectionId, modeId]) => {
            const to = targets.get(collectionId)?.get(modeId);
            return to ? [{ collectionId, from: modeId, to }] : [];
          },
        )
      : [];

  const found: Array<LayerMode & { from: string }> = [];
  for (const [index, page] of figma.root.children.entries()) {
    await page.loadAsync();
    for (const node of [
      page,
      ...page.findAll((node) => matches(node).length > 0),
    ]) {
      for (const match of matches(node))
        found.push({ nodeId: node.id, ...match });
    }
    await pause(
      () =>
        `Finding layers set to moved modes (page ${index + 1} of ${figma.root.children.length})`,
    );
  }

  // A layer in an instance with the mode of the layer it comes from follows that layer to the new mode.
  const modeOf = new Map(
    found.map(({ nodeId, collectionId, from }) => [
      `${nodeId}|${collectionId}`,
      from,
    ]),
  );
  return found
    .filter(({ nodeId, collectionId, from }) => {
      const source = sourceLayerId(nodeId);
      return !source || modeOf.get(`${source}|${collectionId}`) !== from;
    })
    .map(({ nodeId, collectionId, to }) => ({ nodeId, collectionId, to }));
}

/** Sets each layer to the new mode. `modeId` gives the real ID of a planned mode. */
export async function applyLayerModes(
  layers: LayerMode[],
  modeId: (planned: string) => string,
  log: ImportLog,
  pause: Pause,
): Promise<void> {
  if (layers.length === 0) return;
  const started = Date.now();
  const collections = new Map<string, VariableCollection | null>();
  const loadedFonts = new Set<string>();
  const failed: string[] = [];
  let moved = 0;
  for (const [index, { nodeId, collectionId, to }] of layers.entries()) {
    const node = await figma.getNodeByIdAsync(nodeId);
    if (!collections.has(collectionId)) {
      collections.set(
        collectionId,
        await figma.variables.getVariableCollectionByIdAsync(collectionId),
      );
    }
    const collection = collections.get(collectionId);
    if (
      !node ||
      !collection ||
      !('setExplicitVariableModeForCollection' in node)
    ) {
      continue;
    }
    // Figma needs the fonts of the text in a layer loaded to change its mode.
    for (const font of fontsIn(node)) {
      const key = `${font.family} ${font.style}`;
      if (loadedFonts.has(key)) continue;
      try {
        await figma.loadFontAsync(font);
      } catch {
        // Setting the mode may still work; if not, it's reported below.
      }
      loadedFonts.add(key);
    }
    try {
      node.setExplicitVariableModeForCollection(collection, modeId(to));
      moved++;
    } catch {
      failed.push(node.name);
    }
    await pause(
      () => `Moving layers to the new modes (${index + 1} of ${layers.length})`,
    );
  }
  if (failed.length > 0) {
    log.warnings.push(
      `Couldn’t set ${failed.length === 1 ? 'this layer' : `these ${failed.length} layers`} to its moved mode, so it shows the first one: ${failed.join(', ')}`,
    );
  }
  log.timings.push(
    `Layers set to moved modes: ${moved} in ${Date.now() - started} ms`,
  );
}

function fontsIn(node: BaseNode): FontName[] {
  const texts =
    node.type === 'TEXT'
      ? [node]
      : 'findAllWithCriteria' in node
        ? node.findAllWithCriteria({ types: ['TEXT'] })
        : [];
  return texts.flatMap((text) =>
    text.characters.length > 0
      ? text.getRangeAllFontNames(0, text.characters.length)
      : text.fontName === figma.mixed
        ? []
        : [text.fontName],
  );
}
