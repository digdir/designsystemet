// Which steps the wizard has, and what the file needs. Pure, so the wizard's steps can be tested without a UI.

import type { LastImport, MigrationInfo } from '../types';

/**
 * What the wizard was opened for: the whole file (Update file on the start view), or one part of it, from the
 * utilities: only the theme, or only the UI kit's components.
 */
export type WizardMode = 'file' | 'import' | 'update';

/** The parts of the work the wizard does. In the file mode the user chooses them on the check step. */
export type WizardScope = { import: boolean; update: boolean };

export type StepId =
  | 'check'
  | 'import'
  | 'updates'
  | 'decisions'
  | 'preview'
  | 'applying'
  | 'done';

/** Each step's heading, also the name the step indicator gives it. */
export const STEP_TITLES: Record<StepId, string> = {
  check: 'Check your file',
  import: 'Import theme',
  updates: 'UI kit updates',
  decisions: 'Decisions',
  preview: 'Preview',
  applying: 'Updating the file',
  done: 'Done',
};

/** The scope a mode starts with. The file mode's comes from the check, so it starts with nothing. */
export function initialScope(mode: WizardMode): WizardScope {
  return { import: mode === 'import', update: mode === 'update' };
}

/**
 * The wizard's steps, in order: the check (in the file mode), the parts in scope, the decisions when the plan asks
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
    mode === 'file' && 'check',
    scope.import && 'import',
    scope.update && 'updates',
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

/** All UI kit updates, the ones the file needs first. Each group keeps the release order. */
export function sortUpdates(available: MigrationInfo[]): MigrationInfo[] {
  return [
    ...available.filter(isNeeded),
    ...available.filter((migration) => !isNeeded(migration)),
  ];
}

/**
 * What an update's status is in this file, for the list on the UI kit updates step. An applied one names what it
 * left out, e.g. pages the user chose not to update, as running it again updates them.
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
  return 'Not applied to this file yet.';
}

/** E.g. "3 Dec", or "3 Dec, 14:05" with the time. */
export const formatDate = (iso: string, withTime = false): string =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  });

/** The result of checking the theme against the config kept in the file. */
export type ThemeCheck =
  /** Planned an import with the kept config: this many changes. */
  | { kind: 'planned'; changes: number }
  /** The plan couldn't be made, e.g. a font is missing. */
  | { kind: 'failed'; message: string }
  /** Not checked: the file has no theme, or no config kept from an import. */
  | { kind: 'none' };

export type Need = { needed: boolean; text: string };

/**
 * What the check step says about each part, and whether it's needed, which ticks it. The step shows the config from
 * the last import in a card above, with its themes and date, so the texts only refer to it.
 */
export function fileNeeds({
  hasTheme,
  lastImport,
  themeCheck,
  available,
}: {
  hasTheme: boolean;
  lastImport?: LastImport;
  themeCheck: ThemeCheck;
  available: MigrationInfo[];
}): { import: Need; update: Need } {
  const theme: Need = !hasTheme
    ? { needed: true, text: 'This file has no theme yet.' }
    : !lastImport
      ? {
          needed: true,
          text: 'This file has a theme, but the plugin doesn’t know the config it came from. Import your config to make sure the variables match it.',
        }
      : themeCheck.kind === 'failed'
        ? {
            needed: true,
            text: `Couldn’t compare your theme with the config from your last import: ${themeCheck.message}`,
          }
        : themeCheck.kind === 'planned' && themeCheck.changes > 0
          ? {
              needed: true,
              text: `Your theme differs from the config from your last import. Importing it again makes ${themeCheck.changes.toLocaleString('en')} ${themeCheck.changes === 1 ? 'change' : 'changes'}, e.g. from a new version of the plugin.`,
            }
          : {
              needed: false,
              text: 'Your theme matches the config from your last import. Import only if you have a new config.',
            };

  const needed = available.filter(isNeeded);
  const inFile = available.some((migration) => migration.inFile);
  const update: Need =
    needed.length > 0
      ? {
          needed: true,
          text: `${needed.length} ${needed.length === 1 ? 'update' : 'updates'} not applied: ${needed.map(({ title }) => title).join(', ')}.`,
        }
      : !inFile
        ? {
            needed: false,
            text: 'This file doesn’t look like a copy of the UI kit.',
          }
        : {
            needed: false,
            text: 'The UI kit’s components are up to date.',
          };

  return { import: theme, update };
}
