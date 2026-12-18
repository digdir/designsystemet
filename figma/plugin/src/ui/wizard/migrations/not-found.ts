import type { MigrationSummary } from '../../../types';

/** Said once, above the lines, so each line only names what's missing. */
export const NOT_FOUND_INTRO =
  'These aren’t in this file, so they weren’t updated. If you renamed one, give it its old name back, and run the migration again.';

/** Under the lines, when a page is missing. */
export const PAGE_SYMBOLS_NOTE =
  'Symbols in front of page names, like ❖, are ignored.';

export type NotFoundList = {
  lines: string[];
  /** How many things are missing: pages, components and the rest, e.g. for `3 not found`. */
  count: number;
  /** Whether a page is missing; see `PAGE_SYMBOLS_NOTE`. */
  pages: boolean;
};

/**
 * What the migrations didn't find, a line per page, e.g. `Suggestion page: Multi suggestion, .Clearable`, sorted by
 * page, then what else they skipped, e.g. a missing variable. Without duplicates, and without migrations that
 * couldn't run.
 */
export function notFoundList(summaries: MigrationSummary[]): NotFoundList {
  const pages = new Set<string>();
  const components = new Map<
    string,
    { page: string; as?: string; names: Set<string> }
  >();
  const other = new Set<string>();
  for (const { notFound, warnings, error } of summaries) {
    if (error) continue;
    for (const page of notFound?.pages ?? []) pages.add(page);
    for (const { page, as, names } of notFound?.components ?? []) {
      const key = `${page}|${as ?? ''}`;
      const entry = components.get(key) ?? { page, as, names: new Set() };
      for (const name of names) entry.names.add(name);
      components.set(key, entry);
    }
    for (const warning of warnings) other.add(warning);
  }

  const byPage = [
    ...[...pages].map((page) => ({ page, line: `${page} page` })),
    ...[...components.values()].map(({ page, as, names }) => ({
      page,
      line: `${page} page${as ? ` (used as the ${as} page)` : ''}: ${[...names].join(', ')}`,
    })),
  ].sort((a, b) => a.page.localeCompare(b.page));
  return {
    lines: [...byPage.map(({ line }) => line), ...other],
    count:
      pages.size +
      [...components.values()].reduce((n, { names }) => n + names.size, 0) +
      other.size,
    pages: pages.size > 0,
  };
}
