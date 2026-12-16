// The log as Markdown, for pasting into an issue: the plugin's version, the error and warnings, what the import
// changed by collection, and what each migration changed by page and component. Timings are left out.

import type {
  ImportChange,
  ImportValue,
  ImportValueChange,
  MigrationSummary,
  Notification,
} from '../../../types';

export type LogContent = {
  /** The plugin's version, as issues are about a version. */
  version: string;
  notifications: Notification[];
  /** What the import kept of the user's own, though it isn't in the config. */
  kept?: string[];
  /** Whether an import ran, so its section is there also when it changed nothing. */
  imported: boolean;
  changes: ImportChange[];
  migrations: MigrationSummary[];
};

export function formatLog({
  version,
  notifications,
  kept = [],
  imported,
  changes,
  migrations,
}: LogContent): string {
  const sections = [`# Designsystemet plugin log`, `Plugin version ${version}`];
  const errors = notifications.filter(({ kind }) => kind === 'error');
  for (const { text, details = [] } of errors) {
    sections.push('## Error', text);
    if (details.length > 0) sections.push(list(details));
  }
  // A warning notification's text only counts its lines, e.g. "3 warnings:".
  const warnings = notifications
    .filter(({ kind }) => kind === 'warning')
    .flatMap(({ text, details = [] }) =>
      details.length > 0 ? details : [text],
    );
  if (warnings.length > 0) sections.push('## Warnings', list(warnings));
  if (kept.length > 0) sections.push('## Kept', list(kept));
  if (imported) sections.push(...importSection(changes));
  if (migrations.length > 0) sections.push(...migrationsSection(migrations));
  return sections.join('\n\n');
}

/** What the import changed, by collection, then text and effect styles, each change on a line. */
function importSection(changes: ImportChange[]): string[] {
  if (changes.length === 0) return ['## Import', 'Nothing was changed.'];
  const groups = new Map<string, ImportChange[]>();
  for (const change of changes) {
    const title = groupTitle(change);
    groups.set(title, [...(groups.get(title) ?? []), change]);
  }
  // Collections first, then styles, as the import makes them.
  const isStyles = (title: string) =>
    title === TEXT_STYLES || title === EFFECT_STYLES;
  const titles = [...groups.keys()].sort(
    (a, b) => Number(isStyles(a)) - Number(isStyles(b)),
  );
  return [
    '## Import',
    ...titles.flatMap((title) => [
      `### ${title}`,
      list((groups.get(title) ?? []).map(formatImportChange)),
    ]),
  ];
}

const TEXT_STYLES = 'Text styles';
const EFFECT_STYLES = 'Effect styles';

const groupTitle = (change: ImportChange): string =>
  change.kind === 'text-style'
    ? TEXT_STYLES
    : change.kind === 'effect-style'
      ? EFFECT_STYLES
      : `${change.collection ?? change.name}`;

const KIND_NAMES: Record<ImportChange['kind'], string> = {
  collection: 'collection',
  mode: 'mode',
  variable: 'variable',
  'text-style': 'text style',
  'effect-style': 'effect style',
};

/**
 * One change, under its collection's heading, e.g. "Updated variable `color/accent/1`: Light `#0062BA` → `#0A71C0`".
 * With more than one value, e.g. a new color's mode, each value is on a line of its own, in a list under it.
 */
export function formatImportChange(change: ImportChange): string {
  const { action, kind, name } = change;
  const verb = action[0].toUpperCase() + action.slice(1);
  // A new color's values, or a renamed one's, are listed with the mode; a variable's or style's, with it.
  const lines = (change.values ?? []).map((value) =>
    formatValueChange(value, action === 'updated'),
  );
  const values =
    lines.length === 0
      ? ''
      : lines.length === 1
        ? `: ${lines[0]}`
        : lines.map((line) => `\n  - ${line}`).join('');
  if (kind === 'mode' && action === 'renamed') {
    return `Renamed mode ${code(name)} → ${code(change.to ?? '')}${values}`;
  }
  if (kind === 'mode' && action === 'moved') {
    return `Moved mode ${code(name)}, to put the config’s first color first`;
  }
  return `${verb} ${KIND_NAMES[kind]} ${code(name.trim())}${values}`;
}

/** E.g. "accent · Light `#0062BA` → `#0A71C0`", or "accent · Light `#0062BA`" for a new variable. */
function formatValueChange(
  { field, from, to }: ImportValueChange,
  updated: boolean,
): string {
  return updated
    ? `${field} ${valueText(from)} → ${valueText(to)}`
    : `${field} ${valueText(to)}`;
}

const valueText = (value: ImportValue | undefined): string =>
  value ? code(value.text) : 'none';

/** Each migration: what it changed, by page and component, and what it didn't find. */
function migrationsSection(migrations: MigrationSummary[]): string[] {
  return [
    '## Migrations',
    ...migrations.flatMap((summary) => {
      const { title, pages, total, warnings, error } = summary;
      if (error) return [`### ${title}`, `Couldn’t run: ${error}`];
      const components = pages.reduce(
        (n, page) => n + page.components.length,
        0,
      );
      return [
        `### ${title}`,
        total === 0
          ? 'Nothing was changed.'
          : `Made ${plural(total, 'change')} to ${plural(components, 'component')} on ${plural(pages.length, 'page')}.`,
        ...pages.flatMap((page) => [
          `#### ${page.name}`,
          page.components
            .map((component) =>
              [
                `- ${code(component.name)}`,
                ...component.changes.map(
                  ({ what, from, to, count }) =>
                    `  - ${what}: ${code(from)} → ${code(to)}, ${plural(count, 'layer')}`,
                ),
              ].join('\n'),
            )
            .join('\n'),
        ]),
        ...(warnings.length > 0 ? ['#### Not found', list(warnings)] : []),
      ];
    }),
  ];
}

const list = (lines: string[]): string =>
  lines.map((line) => `- ${line}`).join('\n');

/** A name or value as code, so Markdown doesn't format it, e.g. `_Header`. A backtick in it would end the code. */
const code = (text: string): string => `\`${text.replaceAll('`', "'")}\``;

const plural = (count: number, word: string): string =>
  `${count.toLocaleString('en')} ${word}${count === 1 ? '' : 's'}`;
