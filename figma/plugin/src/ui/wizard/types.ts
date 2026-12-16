// The wizard's state, shared by its hook and its steps.

import type { ImportChange, MigrationSummary } from '../../types';
import type { Progress } from './progress/progress';
import type { StepId, WizardScope } from './steps';

/** The steps, and the screens between them: planning the preview, and the log of what changed. */
export type Screen = StepId | 'planning' | 'log';

export type Plan = {
  planId: string;
  warnings: string[];
  /** What the user made that the import keeps; see `keptNotification`. */
  kept: string[];
  /** What the preview lists; see `previewChanges`. */
  changes: ImportChange[];
  migrations: MigrationSummary[];
};

export type Result = {
  failed: boolean;
  message: string;
  changes: ImportChange[];
  warnings: string[];
  kept: string[];
  timings: string[];
  migrations: MigrationSummary[];
  savedVersion?: string;
};

export type State = {
  screen: Screen;
  scope: WizardScope;
  /** The chosen UI kit update's ID, in a list so the plan can take several. */
  updates: string[];
  plan: Plan | null;
  progress: Progress | null;
  result: Result | null;
  /** Why the last plan couldn't be made, shown on the step it was made from. */
  error?: string;
  /** Shown with the preview, e.g. that the file changed since the last one. */
  notice?: string;
  /** The only migration due was chosen for the user, so the list was skipped. Going back shows it. */
  autoChosen?: boolean;
};
