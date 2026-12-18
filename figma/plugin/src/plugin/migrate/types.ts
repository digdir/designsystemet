// Migrations update the layers in a copy of the UI kit when a release changes which variables its components
// use, e.g. when they stop using the neutral color. An import only updates variables and styles.
//
// A migration first runs as a preview, which lists what it would do without changing anything, then for real.

import type { MigrationChangeSummary, NotFound } from '../../types';
import type { Pause } from '../engine/pause';
import type { Decisions, Question } from '../engine/questions';
import type { VariableSource } from './planned-variables';
import type { PreparedRebind } from './rebind';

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
  /** Its ID in the file, to show it there. */
  componentId?: string;
};

export type MigrationLog = {
  /** The changes, each with how many layers it applies to. Added with `countChange`. */
  changes: Map<string, MigrationChange>;
  /** What was skipped or could not be done, e.g. a variable that isn't in the file. */
  warnings: string[];
  /** The pages and components that aren't in the file. */
  notFound?: NotFound;
  /** The migration's pages that weren't found in the file, by stamp, name or components. */
  missingPages?: string[];
  /** What the user can answer, e.g. which page a missing page is. Unanswered, each has its default. */
  questions?: Question[];
  /** A fingerprint of what the migration plans to change, to check the file hasn't changed before applying. */
  fingerprint?: string;
};

export type MigrationContext = {
  /** When true, nothing is written; the log lists what would change. */
  dryRun: boolean;
  log: MigrationLog;
  pause: Pause;
  /** Answers to the questions the migration asked; see `MigrationLog.questions`. */
  decisions?: Decisions;
  /**
   * When applying: the fingerprint of the plan that was previewed. If the plan made now differs, the file has
   * changed, and nothing is changed: a StaleError is thrown.
   */
  expect?: string;
  /** When applying: called once, right before the first change, e.g. to save a version. */
  beforeWrite?: () => Promise<void>;
  /**
   * When applying: called right after the changes, in the same undo step, e.g. to record that the migration was
   * applied, so one Undo takes back both.
   */
  afterWrite?: () => void;
  /**
   * The variables to plan with, e.g. as an import will leave them, so the migration can use variables the import
   * adds. Without it, the file's. A migration planned with them is applied with `applyPreparedRebind`.
   */
  variables?: VariableSource;
  /** In a preview: gets each planned rebind, to apply it later as it was planned. */
  onPrepared?: (prepared: PreparedRebind) => void;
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
