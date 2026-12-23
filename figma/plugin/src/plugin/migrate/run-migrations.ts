// The migrations, and running them. The user chooses one, previews what it would change, and applies it.
// Applied migrations are recorded in the file, so the UI can show when. A migration can run again, e.g. on
// components added later; one that has already run finds nothing to change.

import pkg from '../../../package.json';
import type { MigrationInfo, MigrationSummary } from '../../types';
import { createPause, type Pause } from '../engine/pause';
import type { Decisions } from '../engine/questions';
import { StaleError } from '../engine/stale';
import { saveVersion } from '../session/save-version';
import { mutedColors } from './migrations/muted-colors';
import type { VariableSource } from './planned-variables';
import {
  createVariableIndex,
  isUiKitCopy,
  type PreparedRebind,
  refName,
} from './rebind';
import type { Migration, MigrationLog } from './types';

/** All migrations, oldest first. Add new ones at the end; they run in this order. */
export const MIGRATIONS: Migration[] = [mutedColors];

const DATA_KEY = 'migrations';

/**
 * What's stored on the document per applied migration, as JSON under one plugin data key. Fields are only ever
 * added: a file keeps what other plugin versions wrote.
 */
type AppliedMigrations = Record<
  string,
  {
    appliedAt: string;
    pluginVersion: string;
    /** What the migration left out, as the user chose or by default. */
    skipped?: Skipped;
  }
>;

type Skipped = NonNullable<MigrationInfo['skipped']>;

/**
 * What a migration left out: the pages and components it asked about and didn't get, as the user chose. A
 * component's question ID is `missing-component:<page>:<name>`; the migrations' page names have no `:`.
 */
function skippedOf(
  log: Pick<MigrationLog, 'missingPages' | 'questions'>,
): Skipped {
  return {
    pages: log.missingPages ?? [],
    components: (log.questions ?? []).flatMap(({ kind, id }) => {
      if (kind !== 'missing-component') return [];
      const [, page, ...name] = id.split(':');
      return [{ page, name: name.join(':') }];
    }),
  };
}

/** Components as earlier plugin versions recorded them, as `page/name`, read as `{ page, name }`. */
function readSkipped(skipped: Skipped | undefined): Skipped | undefined {
  if (!skipped) return undefined;
  return {
    pages: skipped.pages ?? [],
    components: (skipped.components ?? []).map((component) => {
      if (typeof component !== 'string') return component;
      const [page, ...name] = (component as string).split('/');
      return { page, name: name.join('/') };
    }),
  };
}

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

/** Records the migrations that ran without an error as applied, with what they left out. */
export function recordSummaries(summaries: MigrationSummary[]): void {
  recordApplied(
    summaries
      .filter((summary) => !summary.error)
      .map(({ id, questions = [], pagesLeftOut }) => ({
        id,
        skipped: skippedOf({
          // Pages the user left out are only in `pagesLeftOut`; the questions have the ones not found.
          missingPages:
            pagesLeftOut ??
            questions
              .filter(({ kind }) => kind === 'missing-page')
              .map(({ id: questionId }) =>
                questionId.slice('missing-page:'.length),
              ),
          questions,
        }),
      })),
  );
}

/** Starts a run: each migration is recorded once in it. */
export function startRecording(): void {
  recorded.clear();
}

/** Records migrations as applied now, with what they left out, unless this run already did. */
function recordApplied(
  migrations: Array<{ id: string; skipped: Skipped }>,
): void {
  const applied = readApplied();
  for (const { id, skipped } of migrations) {
    if (recorded.has(id)) continue;
    // Kept: fields other plugin versions wrote. Replaced: when, by which version, and what was left out.
    const { skipped: _, ...earlier } = applied[id] ?? {};
    applied[id] = {
      ...earlier,
      appliedAt: new Date().toISOString(),
      pluginVersion: pkg.version,
      ...((skipped.pages.length > 0 || skipped.components.length > 0) && {
        skipped,
      }),
    };
    recorded.add(id);
  }
  writeApplied(applied);
}

/** Writes the record, only when it changed, so an unchanged record adds no undo step. */
function writeApplied(applied: AppliedMigrations): void {
  const json = JSON.stringify(applied);
  if (json !== figma.root.getPluginData(DATA_KEY)) {
    figma.root.setPluginData(DATA_KEY, json);
  }
}

/** The migrations recorded during the current run, so each is recorded once. */
const recorded = new Set<string>();

/** The migrations, oldest first. `variables` are the file's own, by `refName`, to tell which need an import first. */
export function listMigrations(
  variables: { has: (name: string) => boolean } = new Set(),
): MigrationInfo[] {
  const applied = readApplied();
  return MIGRATIONS.map(({ id, title, description, pages, requires }) => ({
    id,
    title,
    description,
    appliedAt: applied[id]?.appliedAt,
    skipped: readSkipped(applied[id]?.skipped),
    inFile: isUiKitCopy(pages),
    needsImport: requires.some((ref) => !variables.has(refName(ref))),
  }));
}

/**
 * Saves a version of the file named after the chosen migrations. Returns its name, or undefined if none was saved;
 * see `saveVersion`.
 */
export async function saveVersionBeforeMigrations(
  ids: string[],
): Promise<string | undefined> {
  const titles = MIGRATIONS.filter(({ id }) => ids.includes(id)).map(
    ({ title }) => title,
  );
  if (titles.length === 0) return undefined;
  return saveVersion('Before migration', { migrations: titles });
}

export type RunOptions = {
  decisions?: Decisions;
  /** When applying: the fingerprint of each migration's previewed plan, by ID; see `MigrationContext.expect`. */
  expect?: Record<string, string>;
  /** When applying: called once, right before the first change; see `MigrationContext.beforeWrite`. */
  beforeWrite?: () => Promise<void>;
  onPlanned?: (id: string, fingerprint: string) => void;
  /** The variables to plan with, e.g. as an import will leave them; see `MigrationContext.variables`. */
  variables?: VariableSource;
  /** In a preview: gets each migration's planned rebinds, to apply them later; see `applyPreparedRebind`. */
  onPrepared?: (id: string, prepared: PreparedRebind) => void;
};

/**
 * Runs the chosen migrations, oldest first. In a dry run nothing is written, and each migration is previewed
 * on the file as it is now, not as the ones before it would leave it.
 */
export async function runMigrations(
  ids: string[],
  dryRun: boolean,
  onDetail: (detail: string) => void = () => {},
  options: RunOptions = {},
): Promise<MigrationSummary[]> {
  const chosen = MIGRATIONS.filter((migration) => ids.includes(migration.id));
  const pause = createPause(onDetail);
  const summaries: MigrationSummary[] = [];

  if (dryRun) {
    for (const migration of chosen) {
      summaries.push(await runMigration(migration, true, pause, options));
    }
    return summaries;
  }

  // One undo step for all the migrations and their record, so one Undo takes back both, also after a migration
  // fails partway. Each migration makes its changes without pausing, as a pause would split the undo step.
  recorded.clear();
  figma.commitUndo();
  try {
    for (const migration of chosen) {
      summaries.push(await runMigration(migration, false, pause, options));
    }
    // A migration that changed something is recorded with its changes; one that had nothing to change, here.
    recordSummaries(summaries);
  } catch (error) {
    // A migration finds the file changed before it changes anything, so nothing has changed unless one before it
    // did. Then it's an error like any other, as the file is partly migrated.
    if (
      error instanceof StaleError &&
      summaries.every((summary) => summary.total === 0)
    )
      throw error;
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
  {
    decisions,
    expect,
    beforeWrite,
    onPlanned,
    variables: source,
    onPrepared,
  }: RunOptions,
): Promise<MigrationSummary> {
  const log: MigrationLog = { changes: new Map(), warnings: [] };
  // Planned with an import, the variables it needs may be ones the import adds.
  const variables = source ?? (await createVariableIndex());
  const summary = (error?: string): MigrationSummary => ({
    id: migration.id,
    title: migration.title,
    description: migration.description,
    ...summarize(log),
    colorSchemes: variables.colorSchemes,
    warnings: log.warnings,
    ...(log.notFound && { notFound: log.notFound }),
    questions: log.questions ?? [],
    pagesLeftOut: log.missingPages ?? [],
    error,
  });

  const missing = migration.requires.filter(
    (ref) => !variables.local.has(refName(ref)),
  );
  if (missing.length > 0) {
    return summary(
      `This file doesn't have ${missing.map(refName).join(', ')}. Import a config made with the latest theme builder first.`,
    );
  }

  // A migration that couldn't run in the preview, e.g. as a variable was missing then, has no plan to compare with.
  // Applying it would make changes nobody saw, so it's planned again.
  if (!dryRun && expect && expect[migration.id] === undefined) {
    throw new StaleError();
  }

  await migration.run({
    dryRun,
    log,
    pause,
    decisions,
    expect: expect?.[migration.id],
    beforeWrite,
    afterWrite: () =>
      recordApplied([{ id: migration.id, skipped: skippedOf(log) }]),
    variables: source,
    onPrepared:
      onPrepared && ((prepared) => onPrepared(migration.id, prepared)),
  });
  if (log.fingerprint) onPlanned?.(migration.id, log.fingerprint);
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
  for (const {
    page,
    component,
    componentId,
    ...change
  } of log.changes.values()) {
    let pageEntry = pages.find((p) => p.name === page);
    if (!pageEntry) {
      pageEntry = { name: page, components: [] };
      pages.push(pageEntry);
    }
    let entry = pageEntry.components.find(
      (c) => c.name === component && c.id === componentId,
    );
    if (!entry) {
      entry = {
        name: component,
        ...(componentId && { id: componentId }),
        changes: [],
      };
      pageEntry.components.push(entry);
    }
    entry.changes.push(change);
    total += change.count;
  }
  pages.sort((a, b) => a.name.localeCompare(b.name));
  return { pages, total };
}
