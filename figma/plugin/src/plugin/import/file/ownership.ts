// What the import created. Variables and styles it creates are marked with plugin data, and the IDs of the
// modes it creates are stored on their collection, as modes can't hold plugin data. Later imports only delete
// or rename what is marked, so modes, variables and styles added by hand are kept (issue #5470).
//
// Files imported into before marking existed have no marks. Items in them whose names match the config are
// marked when the import updates them; the rest are kept and reported, as they can't be shown to be the
// plugin's.

import pkg from '../../../../package.json';
import type { QuestionOption } from '../../engine/questions';

/**
 * What the import stores on a variable, style or collection, as JSON under one plugin data key. More fields can be
 * added later (e.g. the CSS variable a variable is built as) without new keys. Fields are only ever added: a file
 * keeps what other plugin versions wrote, so readers check each field and writers keep fields they don't know.
 */
export type ImportData = {
  /**
   * The version of the plugin that last wrote the item. Set on every write, so a variable or style that has it
   * was created by the import, or taken over from an earlier import.
   */
  pluginVersion?: string;
  /**
   * On variables and styles: the name the import gave the item. An item renamed after the import, or duplicated
   * under a new name, counts as made by hand, so people can copy and build on what the import creates.
   */
  name?: string;
  /** On collections: the IDs of the modes the import created, as modes can't hold plugin data. */
  modes?: string[];
};

// Plugin data is private to this plugin, so the key only needs to be unique within it.
const DATA_KEY = 'import';

type PluginDataItem = Pick<PluginDataMixin, 'getPluginData' | 'setPluginData'>;
/** A variable or style. */
type NamedPluginDataItem = PluginDataItem & { name: string };
type Mode = { modeId: string; name: string };

/** The import's data on an item. Empty if it has none, or if it can't be read. */
export function readImportData(item: PluginDataItem): ImportData {
  try {
    const data: unknown = JSON.parse(item.getPluginData(DATA_KEY) || '{}');
    return typeof data === 'object' && data !== null && !Array.isArray(data)
      ? (data as ImportData)
      : {};
  } catch {
    return {};
  }
}

/**
 * Adds fields to the import's data on an item, and stamps it with this plugin's version. Fields that aren't
 * given are kept, including ones written by other plugin versions. Nothing is written if nothing changed.
 */
export function updateImportData(
  item: PluginDataItem,
  fields: ImportData,
): void {
  const json = JSON.stringify({
    ...readImportData(item),
    ...fields,
    pluginVersion: pkg.version,
  });
  if (json !== item.getPluginData(DATA_KEY)) {
    item.setPluginData(DATA_KEY, json);
  }
}

/**
 * Whether the import created this variable or style, or took it over from an earlier import, and it still has the
 * name the import gave it. One renamed since, or a duplicate under a new name, counts as made by hand. Data written
 * before names were stored has none, and counts as the import's.
 */
export function isManaged(item: NamedPluginDataItem): boolean {
  const { pluginVersion, name } = readImportData(item);
  return (
    typeof pluginVersion === 'string' &&
    (typeof name !== 'string' || name === item.name)
  );
}

/** Marks a variable or style as the import's, under its current name, and stamps the plugin version. */
export function markManaged(item: NamedPluginDataItem): void {
  updateImportData(item, { name: item.name });
}

/** The IDs of the collection's modes the import created. */
export function managedModeIds(collection: PluginDataItem): Set<string> {
  const { modes } = readImportData(collection);
  return new Set(
    Array.isArray(modes) ? modes.filter((id) => typeof id === 'string') : [],
  );
}

export function setManagedModeIds(
  collection: PluginDataItem,
  ids: Iterable<string>,
): void {
  updateImportData(collection, { modes: [...new Set(ids)] });
}

export type ModePlan = {
  /**
   * A mode the import created, renamed to a mode the config adds, when every existing mode would be removed
   * otherwise: a collection always has a mode. Renaming also keeps the values and layers using the mode.
   */
  rename?: { mode: Mode; to: string };
  /** Mode names to add, in config order. */
  add: string[];
  /** Modes the import created that aren't in the config any more. */
  remove: Mode[];
  /** Modes that aren't in the config, but weren't created by the import. */
  keep: Mode[];
  /** Existing modes the import now manages: the ones in the config, and a renamed mode. */
  managed: string[];
};

/**
 * How to make a collection's modes match the config. Only modes the import created are removed or renamed, so a
 * mode made by hand is never touched, even one called "Mode 1" in a collection made by hand with a name from the
 * config. When every existing mode would be removed, as a collection always has a mode, one is renamed to a mode
 * the config adds instead, e.g. the mode Figma gives a collection the import creates.
 */
export function planModes(
  existing: Mode[],
  desired: string[],
  managedIds: Set<string>,
): ModePlan {
  const plan: ModePlan = { add: [], remove: [], keep: [], managed: [] };
  if (desired.length === 0) {
    return plan;
  }

  // Without duplicates, as a mode name the config lists twice is still one mode.
  const wanted = [...new Set(desired)];
  for (const mode of existing) {
    if (wanted.includes(mode.name)) {
      plan.managed.push(mode.modeId);
    } else if (managedIds.has(mode.modeId)) {
      plan.remove.push(mode);
    } else {
      plan.keep.push(mode);
    }
  }
  const existingNames = new Set(existing.map((mode) => mode.name));
  plan.add = wanted.filter((name) => !existingNames.has(name));

  const [first] = plan.remove;
  const [to] = plan.add;
  if (first && to && plan.remove.length === existing.length) {
    plan.rename = { mode: first, to };
    plan.remove.shift();
    plan.add.shift();
    plan.managed.push(first.modeId);
  }

  return plan;
}

/**
 * Splits the existing items that aren't in the config into the ones the import created, which are removed,
 * and the ones it didn't, which are kept.
 */
export function splitLeftovers<T>(
  existing: T[],
  desiredNames: Set<string>,
  {
    name,
    managed,
  }: { name: (item: T) => string; managed: (item: T) => boolean },
): { remove: T[]; keep: T[] } {
  const leftovers = existing.filter((item) => !desiredNames.has(name(item)));
  return {
    remove: leftovers.filter(managed),
    keep: leftovers.filter((item) => !managed(item)),
  };
}

type Named = { id: string; name: string };

/**
 * Items by the group Figma shows them in, in order: `color/fjordgronn/1` is in `color/fjordgronn`. One without a group
 * is a group of its own, by its name. The user's own items are asked about by group, as the items in a group, e.g. a
 * color scale, usually go together.
 */
export function byGroup<T extends Named>(items: T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const slash = item.name.lastIndexOf('/');
    const group = slash > 0 ? item.name.slice(0, slash) : item.name;
    groups.set(group, [...(groups.get(group) ?? []), item]);
  }
  return groups;
}

/** An option for each group, e.g. `color/fjordgronn (12 variables)`. A group of one is listed by the item's name. */
export function groupOptions(
  groups: Map<string, Named[]>,
  many: string,
): QuestionOption[] {
  return [...groups].map(([group, items]) => ({
    value: group,
    label:
      items.length === 1 ? items[0].name : `${group} (${items.length} ${many})`,
  }));
}

/** The IDs of the items in the chosen groups. */
export function idsInGroups(
  groups: Map<string, Named[]>,
  chosen: string[],
): Set<string> {
  return new Set(
    chosen.flatMap((group) => (groups.get(group) ?? []).map(({ id }) => id)),
  );
}

/**
 * A note listing kept items, e.g. "Kept 2 variables in Theme that aren't in the config …: a, b". Not a warning:
 * keeping what the user made is what the import should do, so the log lists them as information.
 */
export function keptNote(
  kind: { one: string; many: string },
  names: string[],
  place?: string,
): string {
  const one = names.length === 1;
  return `Kept ${names.length} ${one ? kind.one : kind.many}${place ? ` in ${place}` : ''} that ${one ? "isn't" : "aren't"} in the config and ${one ? "wasn't" : "weren't"} created by this plugin: ${names.join(', ')}`;
}
