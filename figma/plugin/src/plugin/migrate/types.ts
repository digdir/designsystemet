// Migrations update the layers in a copy of the UI kit when a release changes which variables its components
// use, e.g. when they stop using the neutral color. An import only updates variables and styles.
//
// A migration first runs as a preview, which lists what it would do without changing anything, then for real.

import type { MigrationChangeSummary, MigrationPage } from '../../types';
import type { Pause } from '../import/pause';

/** A variable as a migration sees it: its collection's name and its own name, e.g. `Color` and `border-muted`. */
export type VariableRef = {
  collection: string;
  name: string;
};

/**
 * One kind of change in a component, e.g. Textfield's borders going from neutral border-default to border-muted,
 * with the page the component is on.
 */
export type MigrationChange = MigrationChangeSummary & {
  page: string;
  /** The component the layers are in, as the migration names it, e.g. `_Header`. */
  component: string;
};

/** What a migration found and did. */
export type MigrationLog = {
  /** The changes, each with how many layers it applies to. Added with `countChange`. */
  changes: Map<string, MigrationChange>;
  /** What was skipped or could not be done, e.g. a component that isn't in the file. */
  warnings: string[];
  /**
   * The pages the user can choose to include: when one of the migration's pages wasn't found, the other pages
   * with components on them, and the pages already chosen.
   */
  otherPages?: MigrationPage[];
  /** The migration's pages that weren't found in the file, by stamp, name or components. */
  missingPages?: string[];
};

export type MigrationContext = {
  /** When true, nothing is written; the log lists what would change. */
  dryRun: boolean;
  log: MigrationLog;
  pause: Pause;
  /**
   * Pages the user chose to include, by ID, e.g. a UI kit page renamed so the migration doesn't find it. Every
   * component on them is changed, also ones the migration doesn't know.
   */
  pageIds?: string[];
};

export type Migration = {
  /** Stable ID, stored in the file when the migration has been applied. Never change it. */
  id: string;
  title: string;
  /** What the migration does, shown before it runs. */
  description: string;
  /** Variables that must exist in the file before the migration can run, e.g. ones a newer config adds. */
  requires: VariableRef[];
  /** The UI kit pages the migration changes. A file without any of them has nothing to migrate. */
  pages: string[];
  run: (context: MigrationContext) => Promise<void>;
};
