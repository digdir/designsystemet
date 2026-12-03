// UI -> plugin: validate the pasted config, create its tokens and import them into Figma.
type ImportConfig = {
  type: 'import-config';
  config: string;
};

// Plugin -> UI: sent before each step of the import, so the UI can show progress.
type ImportProgress = {
  type: 'import-progress';
  /** 1-based number of the step that is starting. */
  step: number;
  total: number;
  label: string;
  /** Shown with the step, e.g. to warn that Figma may stop responding while it runs. */
  note?: string;
};

/**
 * A value as the import log and the UI kit update show it. A variable's value is the one its aliases end up with.
 */
export type ImportValue = {
  /** E.g. `#0062BA`, `16` or `Inter Medium`. */
  text: string;
  /** A CSS color, when the value is or has a color, so the log can show a swatch. */
  color?: string;
};

/**
 * A value that changed, or a value a new variable got. `field` is the modes for a variable, e.g. "accent · Light",
 * and what changed for a style, e.g. "Font size".
 */
export type ImportValueChange = {
  field: string;
  /** Not set for a new variable, or when the field had no value. */
  from?: ImportValue;
  /** Not set when the field has no value any more. */
  to?: ImportValue;
};

/**
 * One thing an import did to the file. The UI groups them by collection, and can write each as a line of text.
 * Variables are only the ones designers can pick, not those hidden as they only connect modes.
 */
export type ImportChange = {
  action: 'created' | 'updated' | 'deleted' | 'renamed';
  kind: 'collection' | 'mode' | 'variable' | 'text-style' | 'effect-style';
  /** The collection's name. Not set for styles. */
  collection?: string;
  /** The full name, e.g. `color/accent/base-default`. The collection's name when kind is 'collection'. */
  name: string;
  /** The new name, when renamed. */
  to?: string;
  /** What changed and how, when updated. The values a new variable got, when created. */
  values?: ImportValueChange[];
};

// Plugin -> UI: sent once when the import has finished or failed.
type ImportResult = {
  type: 'import-result';
  status: 'success' | 'error';
  message: string;
  // What the import did (created, renamed, deleted, ...), in the order it did it.
  changes?: ImportChange[];
  // What was skipped or could not be applied (unresolved aliases, skipped styles, rejected scopes, ...).
  warnings?: string[];
  // How long each step, and some parts of steps, took. For debugging slow imports.
  timings?: string[];
};

// UI -> plugin: open a URL in the user's browser. Links in the plugin UI can't do this themselves.
type OpenExternal = {
  type: 'open-external';
  url: string;
};

// UI -> plugin: list the migrations, and which have been applied to this file.
type ListMigrations = {
  type: 'list-migrations';
};

// Plugin -> UI: the migrations, oldest first.
type MigrationsList = {
  type: 'migrations-list';
  migrations: MigrationInfo[];
};

// UI -> plugin: preview (dryRun) or apply the chosen migrations. They run oldest first, whatever the order here.
type RunMigrations = {
  type: 'run-migrations';
  ids: string[];
  dryRun: boolean;
  /** Pages the user chose to include, by ID. Every component on them is changed. */
  pageIds?: string[];
};

// Plugin -> UI: what the migrations would change (dryRun) or changed.
type MigrationsResult = {
  type: 'migrations-result';
  dryRun: boolean;
  status: 'success' | 'error';
  /** One per migration that ran, oldest first. */
  summaries: MigrationSummary[];
  /** The name of the version saved to the version history before the migrations were applied, if one was. */
  savedVersion?: string;
  /** What went wrong, on error. */
  message?: string;
};

// UI -> plugin: stamp the pages and components of the UI kit's source file, so migrations find them in copies
// even after they're renamed. For maintainers; see plugin/stamps/stamps.ts. The result is shown with figma.notify.
type StampUiKit = {
  type: 'stamp-ui-kit';
};

// UI -> plugin: how much of this file is stamped, for the Stamp UI kit card.
type GetStampStatus = {
  type: 'get-stamp-status';
};

// Plugin -> UI: how many pages are stamped. Sent when asked, and when stamping finished or failed.
type StampStatus = {
  type: 'stamp-status';
  stampedPages: number;
};

export type MigrationInfo = {
  id: string;
  title: string;
  description: string;
  /** When the migration was applied to this file, as an ISO date, if it has been. */
  appliedAt?: string;
  /** Whether the file has any of the UI kit pages the migration changes, so it has something to migrate. */
  inFile: boolean;
};

/** A page in the file, for choosing pages a migration should include. */
export type MigrationPage = {
  id: string;
  /** The page's name without the symbols in front. */
  name: string;
};

/** One kind of change in a component, in words, e.g. Stroke: neutral border-subtle → border-muted. */
export type MigrationChangeSummary = {
  /** What on the layers changes, as Figma names it: Fill, Stroke, Text, or a collection's mode, e.g. Color mode. */
  what: string;
  from: string;
  to: string;
  /**
   * The colors as CSS, for swatches, in each collection's default mode, e.g. Light and the first color. Not set
   * for what has none, e.g. a mode or a removed paint.
   */
  fromColor?: string;
  toColor?: string;
  /** How many times: one per layer, or per text range in text with several colors. */
  count: number;
};

export type MigrationSummary = {
  id: string;
  title: string;
  /** What the migration does. */
  description: string;
  /** The changes by page, then by component on it, e.g. `_Header` on the Dialog page. Pages are sorted by name. */
  pages: Array<{
    name: string;
    components: Array<{ name: string; changes: MigrationChangeSummary[] }>;
  }>;
  /** The number of changes made, or that would be. A layer whose fill and border both change counts twice. */
  total: number;
  /** What was skipped, e.g. components that aren't in the file. */
  warnings: string[];
  /**
   * The pages the user can choose to include: when one of the migration's pages wasn't found, the other pages
   * with components on them, and the pages already chosen.
   */
  otherPages: MigrationPage[];
  /** The migration's pages that weren't found in the file, e.g. because they were renamed. */
  missingPages: string[];
  /** Why the migration can't run, e.g. variables it needs are missing. Nothing is changed. */
  error?: string;
};

export type FigmaMessages =
  | ImportConfig
  | ImportProgress
  | ImportResult
  | OpenExternal
  | ListMigrations
  | MigrationsList
  | RunMigrations
  | MigrationsResult
  | StampUiKit
  | GetStampStatus
  | StampStatus;

export type Notification = {
  kind: 'error' | 'warning' | 'info';
  text: string;
  // Optional extra lines (e.g. the list of warnings).
  details?: string[];
};
