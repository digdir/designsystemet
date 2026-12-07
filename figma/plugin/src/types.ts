import type { Question } from './plugin/engine/questions';

// UI -> plugin: plan an import, or UI kit updates, without changing anything. A newer request replaces an older one.
type Plan = {
  type: 'plan';
  /** Goes up with each request; the result has it, so the UI can drop results of older requests. */
  requestId: number;
  /** The config to import. */
  config?: string;
  /** The UI kit updates to plan. They run oldest first, whatever the order here. */
  migrationIds?: string[];
  /** Answers to the plan's questions, by question ID. */
  decisions?: Record<string, string[]>;
};

// Plugin -> UI: sent before each step of planning or applying, so the UI can show progress.
type Progress = {
  type: 'progress';
  requestId: number;
  /** 1-based number of the step that is starting. */
  step: number;
  total: number;
  label: string;
  /** Shown with the step, e.g. to warn that Figma may stop responding while it runs. */
  note?: string;
};

// Plugin -> UI: the plan, or why it couldn't be made.
type PlanResult = {
  type: 'plan-result';
  requestId: number;
  status: 'success' | 'error';
  /** The plan to apply, on success. */
  planId?: string;
  /** What went wrong, on error. */
  message?: string;
  /** For an import: why it can't run, e.g. fonts that aren't in Figma. Then it can't be applied. */
  blockers?: string[];
  /** For an import: what will be skipped, e.g. tokens that couldn't be resolved. */
  warnings?: string[];
  /** For an import: what it will change, as its log will list it. */
  changes?: ImportChange[];
  /** For an import: what the user can decide. Planned with each one's default until answered in `decisions`. */
  questions?: Question[];
  /** For UI kit updates: what each would change, oldest first. */
  migrations?: MigrationSummary[];
};

// UI -> plugin: apply the plan, as planned.
type Apply = {
  type: 'apply';
  requestId: number;
  planId: string;
};

// Plugin -> UI: sent once applying has finished, failed, or found the file changed since the plan.
type ApplyResult = {
  type: 'apply-result';
  requestId: number;
  /** stale: the file changed since the plan, so nothing was changed. `planId` and `migrations` are a new plan. */
  status: 'success' | 'error' | 'stale';
  message: string;
  planId?: string;
  /** For an import: what it did (created, renamed, deleted, ...), in the order it did it. */
  changes?: ImportChange[];
  /** For an import: what was skipped or could not be applied (unresolved aliases, rejected scopes, ...). */
  warnings?: string[];
  /** For an import: how long each step, and some parts of steps, took. For debugging slow imports. */
  timings?: string[];
  /** For UI kit updates: what each changed, or for `stale`, would change now. */
  migrations?: MigrationSummary[];
  /** The version saved to the version history before applying, if one was. */
  savedVersion?: string;
};

/** A value as the import log and the UI kit update show it. For a variable, the value its aliases resolve to. */
export type ImportValue = {
  /** E.g. `#0062BA`, `16` or `Inter Medium`. */
  text: string;
  /** A CSS color for a swatch, when the value has one. */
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
 * One thing an import did to the file. Only variables designers can pick are listed, not the hidden ones that only
 * connect modes.
 */
export type ImportChange = {
  /** moved: a mode removed and added again, to put the modes in the config's order. */
  action: 'created' | 'updated' | 'deleted' | 'renamed' | 'moved';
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

// UI -> plugin: open a URL in the user's browser. Links in the plugin UI can't do this themselves.
type OpenExternal = {
  type: 'open-external';
  url: string;
};

// UI -> plugin: select a component, e.g. one an update changes, and zoom to it.
type ShowNode = {
  type: 'show-node';
  id: string;
};

// UI -> plugin: list the migrations, and which have been applied to this file.
type ListMigrations = {
  type: 'list-migrations';
};

// Plugin -> UI: the migrations, oldest first, and whether the file has a theme.
type MigrationsList = {
  type: 'migrations-list';
  migrations: MigrationInfo[];
  /** Whether the file has the theme's variable collections, from an import or the UI kit. */
  hasTheme: boolean;
  /** An Apply in this file that didn't finish on this device, e.g. as Figma was closed while it ran. */
  unfinished?: Unfinished;
  /** The last import's config, kept in the file. */
  lastImport?: LastImport;
};

/** The config of the last import into a file, kept in it; see plugin/stored-config.ts. */
export type LastImport = {
  config: string;
  /** The config's themes, e.g. `['digdir']`. */
  themes: string[];
  /** When it was imported, as an ISO date. */
  importedAt: string;
};

/** An Apply that started in a file and didn't finish; see plugin/unfinished.ts. */
export type Unfinished = {
  /** When it started, as an ISO date. */
  startedAt: string;
  /** The version saved before it, to restore. */
  savedVersion?: string;
};

// UI -> plugin: forget the Apply that didn't finish, so it isn't mentioned again.
type DismissUnfinished = {
  type: 'dismiss-unfinished';
};

// UI -> plugin: stamp the UI kit's source file, so migrations find its pages and components in copies even after
// they're renamed. For maintainers; see plugin/stamps/stamps.ts. The plugin shows the result with figma.notify.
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
  /** What it left out when it was applied: pages, and components as `page/name`. */
  skipped?: { pages: string[]; components: string[] };
  /** Whether the file looks like a copy of the UI kit, so the migration has something to update. */
  inFile: boolean;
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
  description: string;
  /** The changes by page, then by component, e.g. `_Header` on the Dialog page. Pages are sorted by name. */
  pages: Array<{
    name: string;
    components: Array<{
      name: string;
      /** The component's ID in the file, to show it there. */
      id?: string;
      changes: MigrationChangeSummary[];
    }>;
  }>;
  /** The number of changes made, or that would be. A layer whose fill and border both change counts twice. */
  total: number;
  /**
   * The Color scheme collection's modes, the default first, as the swatches are shown in it, e.g. Light, Dark.
   * Empty or missing if the file has no such collection, or from an older plugin.
   */
  colorSchemes?: string[];
  /** What was skipped, e.g. components that aren't in the file. */
  warnings: string[];
  /** Why the migration can't run, e.g. variables it needs are missing. Nothing is changed. */
  error?: string;
  /** What the user can decide, e.g. which page a missing page is. Planned with each one's default until answered. */
  questions?: Question[];
  /** The migration's pages that weren't updated: not found, or left out by the user. Recorded as skipped. */
  pagesLeftOut?: string[];
};

export type FigmaMessages =
  | Plan
  | Progress
  | PlanResult
  | Apply
  | ApplyResult
  | OpenExternal
  | ListMigrations
  | ShowNode
  | DismissUnfinished
  | MigrationsList
  | StampUiKit
  | GetStampStatus
  | StampStatus;

export type Notification = {
  kind: 'error' | 'warning' | 'info';
  text: string;
  // Optional extra lines (e.g. the list of warnings).
  details?: string[];
};
