import type { ImportChange, ImportValueChange } from '../../../types';

export type ImportAction = ImportChange['action'];
export type ImportKind = ImportChange['kind'];
export type ActionCounts = Record<ImportAction, number>;

/**
 * The order changes are shown in, everywhere: in a group's summary, its sections and the overview's columns.
 * Deleted is last, so it's easy to find.
 */
export const ACTIONS: ImportAction[] = [
  'created',
  'updated',
  'renamed',
  'moved',
  'deleted',
];

/**
 * The changes the preview shows. A mode moved to put the config's first color first isn't one: it's removed and added again
 * only because Figma can't move a mode, and its values don't change. The log after Apply still lists it, e.g. for
 * why layers in a file using this one as a library show the first color.
 */
export const previewChanges = (changes: ImportChange[]): ImportChange[] =>
  changes.filter((change) => change.action !== 'moved');

export const KINDS: ImportKind[] = [
  'collection',
  'mode',
  'variable',
  'text-style',
  'effect-style',
];

const KIND_NAMES: Record<ImportKind, { one: string; many: string }> = {
  collection: { one: 'collection', many: 'collections' },
  mode: { one: 'mode', many: 'modes' },
  variable: { one: 'variable', many: 'variables' },
  'text-style': { one: 'text style', many: 'text styles' },
  'effect-style': { one: 'effect style', many: 'effect styles' },
};

export const kindName = (kind: ImportKind, count: number): string =>
  count === 1 ? KIND_NAMES[kind].one : KIND_NAMES[kind].many;

const noCounts = (): ActionCounts => ({
  deleted: 0,
  renamed: 0,
  moved: 0,
  updated: 0,
  created: 0,
});

/** One row in a group: e.g. the variables created in `color/accent`, with their last names shortened. */
export type ImportChangeRow = {
  /** What the names are in, e.g. `color/accent` or "Modes". Not set for names without a path. */
  label?: string;
  /** The names, a line each, e.g. ["1–18"] or ["base-default", "base-hover"]. */
  names: string[];
  /** Each name with its values: from and to when updated, the values it got when created. */
  items?: Array<{ name: string; values: ImportValueChange[] }>;
};

/** A collection, or the text or effect styles, with its changes by action. */
export type ImportChangeGroup = {
  id: string;
  title: string;
  counts: ActionCounts;
  /** Which were created, for the group's summary when it's short to say; see `whatWasCreated`. */
  created?: CreatedNames;
  sections: Array<{ action: ImportAction; rows: ImportChangeRow[] }>;
};

/** The names of what was created, e.g. `surface-muted` in each color, or the paths they're all in, e.g. `brand4`. */
export type CreatedNames = { names: string[] } | { paths: string[] };

/** How many of each kind were created, updated, renamed and deleted. */
export function countImportChanges(
  changes: ImportChange[],
): Map<ImportKind, ActionCounts> {
  const counts = new Map<ImportKind, ActionCounts>();
  for (const change of changes) {
    const forKind = counts.get(change.kind) ?? noCounts();
    forKind[change.action]++;
    counts.set(change.kind, forKind);
  }
  return new Map(
    KINDS.filter((kind) => counts.has(kind)).map((kind) => [
      kind,
      counts.get(kind) as ActionCounts,
    ]),
  );
}

/**
 * Groups the changes by collection, then by style type, in the order the import made them. In a group, names
 * share a row by the path before their last name, so hundreds of changes become a few rows.
 */
export function groupImportChanges(
  changes: ImportChange[],
): ImportChangeGroup[] {
  const groups = new Map<
    string,
    { title: string; counts: ActionCounts; changes: ImportChange[] }
  >();
  for (const change of changes) {
    const id =
      change.kind === 'text-style'
        ? 'text-styles'
        : change.kind === 'effect-style'
          ? 'effect-styles'
          : `collection:${change.collection}`;
    const title =
      change.kind === 'text-style'
        ? 'Text styles'
        : change.kind === 'effect-style'
          ? 'Effect styles'
          : `${change.collection}`;
    const group = groups.get(id) ?? { title, counts: noCounts(), changes: [] };
    group.counts[change.action]++;
    group.changes.push(change);
    groups.set(id, group);
  }

  // Collections first, then styles, so the order matches the import's.
  const order = (id: string) => (id.startsWith('collection:') ? 0 : 1);
  return [...groups.entries()]
    .sort(([a], [b]) => order(a) - order(b))
    .map(([id, group]) => ({
      id,
      title: group.title,
      counts: group.counts,
      created: whatWasCreated(group.changes),
      sections: ACTIONS.map((action) => ({
        action,
        rows: toRows(group.changes.filter((c) => c.action === action)),
      })).filter((section) => section.rows.length > 0),
    }));
}

/** How many names or paths a group's summary lists for what was created. More than this, and it only counts them. */
const MAX_CREATED = 4;

/**
 * Which were created, in a few words, so a closed group says more than "8 created": the full names when there are
 * few, else the last names when they repeat, e.g. `surface-muted` in each of 8 colors, else the paths they're in,
 * e.g. `color/brand4` for a new color. Nothing when none of these is short.
 */
export function whatWasCreated(
  changes: ImportChange[],
): CreatedNames | undefined {
  const created = changes.filter((c) => c.action === 'created');
  if (created.length === 0) return undefined;
  const unique = (values: string[]) => [...new Set(values)];
  const short = (values: string[]) =>
    values.length > 0 && values.length <= MAX_CREATED;

  const names = unique(created.map((c) => c.name));
  if (short(names)) return { names };
  const leaves = unique(created.map((c) => c.name.split('/').at(-1) ?? ''));
  if (short(leaves)) return { names: leaves };
  // Only when every name has a path, so none is left out.
  const paths = created.map((c) => c.name.slice(0, c.name.lastIndexOf('/')));
  if (paths.every(Boolean) && short(unique(paths))) {
    return { paths: unique(paths) };
  }
  return undefined;
}

function toRows(changes: ImportChange[]): ImportChangeRow[] {
  const rows = new Map<
    string,
    {
      names: string[];
      items: Array<{ name: string; values: ImportValueChange[] }>;
    }
  >();
  const add = (label: string, name: string, change?: ImportChange) => {
    const row = rows.get(label) ?? { names: [], items: [] };
    row.names.push(name);
    if (change?.values) {
      row.items.push({ name, values: change.values });
    }
    rows.set(label, row);
  };

  for (const change of changes) {
    if (change.kind === 'collection') {
      add(COLLECTION, change.name);
    } else if (change.kind === 'mode') {
      add(
        MODES,
        change.action === 'renamed'
          ? `${change.name} → ${change.to}`
          : change.name,
        change,
      );
    } else {
      const slash = change.name.lastIndexOf('/');
      const label = slash === -1 ? TOP_LEVEL : change.name.slice(0, slash);
      const leaf = change.name.slice(slash + 1);
      add(label, leaf, change);
    }
  }

  return [...rows.entries()]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([label, row]) => ({
      label: label || undefined,
      names: shortenNames(row.names),
      // Only when every name has its values, e.g. not for a log from an older version of the plugin.
      items:
        row.items.length > 0 && row.items.length === row.names.length
          ? row.items
          : undefined,
    }));
}

/** The key for names without a path, e.g. `gap`, which have no label. */
const TOP_LEVEL = '';
const COLLECTION = 'Collection';
const MODES = 'Modes';

// The collection and its modes first, as they change the collection itself, then names without a path, then
// paths in the order they came.
const FIRST = [COLLECTION, MODES, TOP_LEVEL];
const rank = (label: string) =>
  FIRST.includes(label) ? FIRST.indexOf(label) : FIRST.length;

/** The names, a line each. When all are numbers, runs of three or more become a range, e.g. "1–18". */
export function shortenNames(names: string[]): string[] {
  if (!names.every((name) => /^\d+$/.test(name))) {
    return names;
  }
  const numbers = [...new Set(names.map(Number))].sort((a, b) => a - b);
  const parts: string[] = [];
  let start = 0;
  for (let i = 1; i <= numbers.length; i++) {
    if (i < numbers.length && numbers[i] === numbers[i - 1] + 1) {
      continue;
    }
    const run = numbers.slice(start, i);
    parts.push(
      ...(run.length >= 3
        ? [`${run[0]}–${run[run.length - 1]}`]
        : run.map(String)),
    );
    start = i;
  }
  return parts;
}

/** How many names a line in `deletedSummary` lists before it only counts the rest. */
const MAX_NAMES = 5;

/**
 * What the import deletes, a sentence per collection and kind, for "Before you apply" in the preview: modes and
 * collections by name, variables and styles by count. E.g. `Color modes “brand1”, “brand2” and “brand3” will be removed.`
 */
export function deletedSummary(changes: ImportChange[]): string[] {
  const groups = new Map<
    string,
    { kind: ImportKind; collection?: string; names: string[] }
  >();
  for (const change of changes) {
    if (change.action !== 'deleted') continue;
    const key = `${change.kind}|${change.collection ?? ''}`;
    const group = groups.get(key) ?? {
      kind: change.kind,
      collection: change.collection,
      names: [],
    };
    group.names.push(change.name);
    groups.set(key, group);
  }
  return [...groups.values()]
    .sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind))
    .map(({ kind, collection, names }) => {
      // The collection before the kind, e.g. "Color modes", as the user sees it in Figma.
      const what = [
        collection && kind !== 'collection' && collection,
        kindName(kind, names.length),
      ]
        .filter(Boolean)
        .join(' ');
      if (kind === 'mode' || kind === 'collection') {
        return `${capitalize(what)} ${listNames(names)} will be removed.`;
      }
      return `${names.length.toLocaleString('en')} ${what} will be removed.`;
    });
}

/**
 * E.g. “a”, “b” and “c”, or “a”, “b”, “c”, “d”, “e” and 2 more for a long list. Quoted, as a name can be ordinary
 * words, e.g. Figma's “Mode 1”.
 */
function listNames(names: string[]): string {
  const more = names.length - MAX_NAMES;
  const listed = names.slice(0, MAX_NAMES).map((name) => `“${name}”`);
  if (more > 0) return `${listed.join(', ')} and ${more} more`;
  if (listed.length === 1) return listed[0];
  return `${listed.slice(0, -1).join(', ')} and ${listed.at(-1)}`;
}

const capitalize = (text: string): string =>
  text[0].toUpperCase() + text.slice(1);

/** What the import will change in short, for the preview, e.g. `93 changes`. */
export const importTotal = (changes: ImportChange[]): string =>
  changes.length === 0
    ? 'Nothing to change'
    : `${changes.length.toLocaleString('en')} ${changes.length === 1 ? 'change' : 'changes'}`;

/** What an import changed in short, with its warnings, e.g. `93 changes, 2 warnings`. */
export function importSummary(
  changeCount: number,
  warningCount: number,
): string {
  return [
    changeCount === 0
      ? 'Nothing was changed'
      : `${changeCount.toLocaleString('en')} ${changeCount === 1 ? 'change' : 'changes'}`,
    warningCount > 0 &&
      `${warningCount} ${warningCount === 1 ? 'warning' : 'warnings'}`,
  ]
    .filter(Boolean)
    .join(', ');
}
