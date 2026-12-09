// Which steps the wizard has, and what the file needs. Pure, so the wizard's steps can be tested without a UI.

import type { MigrationInfo } from '../types';

/** What the wizard was opened for, from the start view: import the theme, or update the UI kit. */
export type WizardMode = 'import' | 'update';

/** The parts of the work. A UI kit update that needs variables from a newer config imports it too. */
export type WizardScope = { import: boolean; update: boolean };

export type StepId =
  | 'updates'
  | 'import'
  | 'decisions'
  | 'preview'
  | 'applying'
  | 'done';

/** Each step's heading, also the name the step indicator gives it. */
export const STEP_TITLES: Record<StepId, string> = {
  updates: 'Choose an update',
  import: 'Add your config',
  decisions: 'Decisions',
  preview: 'Preview',
  applying: 'Updating the file',
  done: 'Done',
};

/** The scope a mode starts with. Updating the UI kit adds the import when the chosen update needs it. */
export function initialScope(mode: WizardMode): WizardScope {
  return { import: mode === 'import', update: mode === 'update' };
}

/**
 * The wizard's steps, in order: choosing a UI kit update, the import when it's in scope, the decisions when the plan asks
 * any, then preview, apply and done. Decisions are counted once a plan has questions, so the total can grow by one
 * after the preview is made.
 */
export function wizardSteps({
  mode,
  scope,
  hasQuestions,
}: {
  mode: WizardMode;
  scope: WizardScope;
  hasQuestions: boolean;
}): StepId[] {
  return [
    mode === 'update' && 'updates',
    scope.import && 'import',
    hasQuestions && 'decisions',
    'preview',
    'applying',
    'done',
  ].filter((step): step is StepId => step !== false);
}

/** The step before this one that the user can go back to, if any. Applying and done can't be gone back from. */
export function previousStep(
  steps: StepId[],
  step: StepId,
): StepId | undefined {
  const index = steps.indexOf(step);
  return index > 0 ? steps[index - 1] : undefined;
}

/** Whether this file needs the update: it's a copy of the UI kit, and the update isn't applied yet. */
export const isNeeded = (migration: MigrationInfo): boolean =>
  migration.inFile && !migration.appliedAt;

/**
 * A UI kit update's status in this file, for its card. An applied one names what it left out, e.g. pages the user chose
 * not to update, as running it again updates them.
 */
export function updateStatus(
  migration: MigrationInfo,
  formatDate: (iso: string) => string,
): string {
  if (migration.appliedAt) {
    const { pages = [], components = [] } = migration.skipped ?? {};
    const leftOut = [
      ...pages.map((page) => `the ${page} page`),
      ...components.map((path) => {
        const [page, ...name] = path.split('/');
        return `${name.join('/')} on the ${page} page`;
      }),
    ];
    return `Applied ${formatDate(migration.appliedAt)}.${
      leftOut.length > 0 ? ` Not updated: ${leftOut.join(', ')}.` : ''
    }`;
  }
  if (!migration.inFile)
    return 'Not applied. This file doesn’t look like a copy of the UI kit.';
  if (migration.needsImport)
    return 'Not applied to this file yet. Needs a newer config, which you import first.';
  return 'Not applied to this file yet.';
}

/** E.g. "3 Dec", or "3 Dec, 14:05" with the time. */
export const formatDate = (iso: string, withTime = false): string =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  });
