// The migrations, and running them. The user chooses one, previews what it would change, and applies it.
// Applied migrations are recorded in the file, so the UI can show when. A migration can run again, e.g. on
// components added later; one that has already run finds nothing to change.

import pkg from '../../../package.json';
import type { MigrationInfo, MigrationSummary } from '../../types';
import { createPause, type Pause } from '../import/pause';
import { saveVersion } from '../save-version';
import { mutedColors } from './migrations/muted-colors';
import { createVariableIndex, hasAnyPage, refName } from './rebind';
import type { Migration, MigrationLog } from './types';

/** All migrations, oldest first. Add new ones at the end; they run in this order. */
export const MIGRATIONS: Migration[] = [mutedColors];

const DATA_KEY = 'migrations';

/** What's stored on the document per applied migration, as JSON under one plugin data key. */
type AppliedMigrations = Record<
  string,
  { appliedAt: string; pluginVersion: string }
>;

function readApplied(): AppliedMigrations {
  try {
    const data: unknown = JSON.parse(
      figma.root.getPluginData(DATA_KEY) || '{}',
    );
    return data && typeof data === 'object' ? (data as AppliedMigrations) : {};
  } catch {
    return {};
  }
}

export function listMigrations(): MigrationInfo[] {
  const applied = readApplied();
  return MIGRATIONS.map(({ id, title, description, pages }) => ({
    id,
    title,
    description,
    appliedAt: applied[id]?.appliedAt,
    inFile: hasAnyPage(pages),
  }));
}

/**
 * Saves a version of the file before the chosen migrations are applied, named after them. Returns the name of
 * the version, or undefined when none was saved; see `saveVersion`.
 */
export async function saveVersionBeforeMigrations(
  ids: string[],
): Promise<string | undefined> {
  const titles = MIGRATIONS.filter(({ id }) => ids.includes(id)).map(
    ({ title }) => title,
  );
  if (titles.length === 0) return undefined;
  return saveVersion(`Before UI kit update: ${titles.join(', ')}`);
}

/**
 * Runs the chosen migrations, oldest first. In a dry run nothing is written, and each migration is previewed
 * on the file as it is now, not as the ones before it would leave it.
 */
export async function runMigrations(
  ids: string[],
  dryRun: boolean,
  onDetail: (detail: string) => void = () => {},
  /** Pages the user chose to include, by ID; see `MigrationContext.pageIds`. */
  pageIds: string[] = [],
): Promise<MigrationSummary[]> {
  const chosen = MIGRATIONS.filter((migration) => ids.includes(migration.id));
  const pause = createPause(onDetail);
  const summaries: MigrationSummary[] = [];

  if (dryRun) {
    for (const migration of chosen) {
      summaries.push(await runMigration(migration, true, pause, pageIds));
    }
    return summaries;
  }

  // One undo step for all the migrations and the record of them, so the record and the layers stay in step.
  // What a migration changed before failing partway is taken back by the same Undo.
  figma.commitUndo();
  try {
    for (const migration of chosen) {
      summaries.push(await runMigration(migration, false, pause, pageIds));
    }
    const applied = readApplied();
    for (const summary of summaries) {
      if (summary.error) continue;
      applied[summary.id] = {
        appliedAt: new Date().toISOString(),
        pluginVersion: pkg.version,
      };
    }
    figma.root.setPluginData(DATA_KEY, JSON.stringify(applied));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `${message.replace(/\.?$/, '.')} Some components may already have changed. Use Undo in Figma to take the changes back.`,
    );
  } finally {
    figma.commitUndo();
  }
  return summaries;
}

async function runMigration(
  migration: Migration,
  dryRun: boolean,
  pause: Pause,
  pageIds: string[],
): Promise<MigrationSummary> {
  const log: MigrationLog = { changes: new Map(), warnings: [] };
  const summary = (error?: string): MigrationSummary => ({
    id: migration.id,
    title: migration.title,
    description: migration.description,
    ...summarize(log),
    warnings: log.warnings,
    otherPages: log.otherPages ?? [],
    missingPages: log.missingPages ?? [],
    error,
  });

  const variables = await createVariableIndex();
  const missing = migration.requires.filter((ref) => !variables.find(ref));
  if (missing.length > 0) {
    return summary(
      `This file doesn't have ${missing.map(refName).join(', ')}. Import a config made with the latest theme builder first.`,
    );
  }

  await migration.run({ dryRun, log, pause, pageIds });
  return summary();
}

/**
 * Groups the changes by page, and on each page by component. The pages are sorted by name; components and
 * changes keep the order they were found in.
 */
export function summarize(
  log: MigrationLog,
): Pick<MigrationSummary, 'pages' | 'total'> {
  const pages: MigrationSummary['pages'] = [];
  let total = 0;
  for (const { page, component, ...change } of log.changes.values()) {
    let pageEntry = pages.find((p) => p.name === page);
    if (!pageEntry) {
      pageEntry = { name: page, components: [] };
      pages.push(pageEntry);
    }
    let entry = pageEntry.components.find((c) => c.name === component);
    if (!entry) {
      entry = { name: component, changes: [] };
      pageEntry.components.push(entry);
    }
    entry.changes.push(change);
    total += change.count;
  }
  pages.sort((a, b) => a.name.localeCompare(b.name));
  return { pages, total };
}
