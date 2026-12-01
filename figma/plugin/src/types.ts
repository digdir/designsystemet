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

// Plugin -> UI: sent once when the import has finished or failed.
type ImportResult = {
  type: 'import-result';
  status: 'success' | 'error';
  message: string;
  // What the import did (created, renamed, deleted, ...).
  info?: string[];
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

export type FigmaMessages =
  | ImportConfig
  | ImportProgress
  | ImportResult
  | OpenExternal;

export type Notification = {
  kind: 'error' | 'warning' | 'info';
  text: string;
  // Optional extra lines (e.g. the list of warnings).
  details?: string[];
};
