import type {
  ImportChange,
  ImportValue,
  ImportValueChange,
  Notification,
} from '../types';

export type ImportAction = ImportChange['action'];
export type ImportKind = ImportChange['kind'];
export type ActionCounts = Record<ImportAction, number>;

/** The order changes are shown in: the risky ones first, the bulk last. */
export const ACTIONS: ImportAction[] = [
  'deleted',
  'renamed',
  'updated',
  'created',
];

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
  updated: 0,
  created: 0,
});

/** One row in a group: e.g. the variables created in `color/accent`, with their last names shortened. */
export type ImportChangeRow = {
  /** What the names are in, e.g. `color/accent` or "Modes". Not set for names without a path. */
  label?: string;
  /** The names, e.g. "1–18" or "base-default, base-hover". */
  names: string;
  /** Each name with its values: from and to when updated, the values it got when created. */
  items?: Array<{ name: string; values: ImportValueChange[] }>;
};

/** A collection, or the text or effect styles, with its changes by action. */
export type ImportChangeGroup = {
  id: string;
  title: string;
  counts: ActionCounts;
  sections: Array<{ action: ImportAction; rows: ImportChangeRow[] }>;
};

/** One line of text per change, as the plugin logged them before, for copying into a bug report. */
export function formatImportChange(change: ImportChange): string {
  const { action, kind, collection, name } = change;
  const verb = action[0].toUpperCase() + action.slice(1);
  switch (kind) {
    case 'collection':
      return `${verb} collection ${name}`;
    case 'mode':
      return action === 'renamed'
        ? `Renamed mode ${name} -> ${change.to} in ${collection}`
        : `${verb} mode ${name} ${action === 'deleted' ? 'from' : 'in'} ${collection}`;
    default: {
      const full =
        kind === 'variable' ? `${collection}/${name}` : `${name}`.trim();
      const details = change.values?.length
        ? `: ${change.values.map((value) => formatValueChange(value, action === 'updated')).join('; ')}`
        : '';
      return `${verb} ${KIND_NAMES[kind].one} ${full}${details}`;
    }
  }
}

/**
 * The whole log as text, for a bug report: the error and warnings, each with its lines, then one line per change.
 * Timings and other info are left out.
 */
export function formatImportLog(
  notifications: Notification[],
  changes: ImportChange[],
): string {
  return [
    ...notifications
      .filter(({ kind }) => kind !== 'info')
      .map(({ text, details = [] }) =>
        [text, ...details.map((line) => `- ${line}`)].join('\n'),
      ),
    [
      'Changes:',
      ...(changes.length > 0 ? changes.map(formatImportChange) : ['none']),
    ].join('\n'),
  ].join('\n\n');
}

/** E.g. "accent · Light #0062BA -> #0A71C0", or "accent · Light #0062BA" for a new variable. */
function formatValueChange(
  { field, from, to }: ImportValueChange,
  updated: boolean,
): string {
  return updated
    ? `${field} ${valueText(from)} -> ${valueText(to)}`
    : `${field} ${valueText(to)}`;
}

/** A value as text, "none" for no value. */
const valueText = (value: ImportValue | undefined): string =>
  value?.text ?? 'none';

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
 * Groups the changes by collection, then text styles and effect styles, in the order the import made them.
 * In a group, variables and styles are put in rows by the path before their last name, so hundreds of
 * changes become a few rows.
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
      sections: ACTIONS.map((action) => ({
        action,
        rows: toRows(group.changes.filter((c) => c.action === action)),
      })).filter((section) => section.rows.length > 0),
    }));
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
      );
    } else {
      const slash = change.name.lastIndexOf('/');
      const label = slash === -1 ? TOP_LEVEL : change.name.slice(0, slash);
      const leaf = change.name.slice(slash + 1);
      add(label, leaf, change);
    }
  }

  // The collection and its modes first, as they change the collection itself, then names at the top level.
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

// The collection and its modes first, then names without a path, then paths in the order they came.
const FIRST = [COLLECTION, MODES, TOP_LEVEL];
const rank = (label: string) =>
  FIRST.includes(label) ? FIRST.indexOf(label) : FIRST.length;

/** Joins names with commas, and writes runs of three or more numbers as a range, e.g. "1–18". */
export function shortenNames(names: string[]): string {
  if (!names.every((name) => /^\d+$/.test(name))) {
    return names.join(', ');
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
      run.length >= 3 ? `${run[0]}–${run[run.length - 1]}` : run.join(', '),
    );
    start = i;
  }
  return parts.join(', ');
}
