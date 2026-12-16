// Updating a file, one step at a time. The steps depend on what the wizard was opened for (see steps.ts): choose a
// UI kit update, import the theme, preview, apply, done. Nothing changes in the file until Apply, so going back only
// plans again. The plan's questions aren't shown: each has the safe answer chosen, and that's what's applied.
//
// The plugin checks, plans and applies (see plugin/session/session.ts). Each request has an ID; only the latest one's result
// is used.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MigrationInfo } from '../../types';
import { onPluginMessage, postToPlugin } from '../lib/plugin-messages';
import { doneTitle } from './done/outcome';
import { previewChanges } from './log/import-changes';
import {
  countedSteps,
  initialScope,
  isNeeded,
  previousStep,
  type StepId,
  type WizardMode,
  wizardSteps,
} from './steps';
import type { Screen, State } from './types';

/**
 * The flow's state, where the user is in it, and what each step's buttons do. The Wizard component shows it; this
 * hook has no markup.
 */
export function useWizard({
  mode,
  available,
  config,
  onExit,
}: {
  mode: WizardMode;
  /** The UI kit updates, from the plugin, or null until it has listed them. */
  available: MigrationInfo[] | null;
  config: string;
  /** Back to the start view. */
  onExit: () => void;
}) {
  const [state, setState] = useState<State>({
    screen: mode === 'import' ? 'import' : 'updates',
    scope: initialScope(mode),
    updates: [],
    plan: null,
    progress: null,
    result: null,
  });
  const update = (changes: Partial<State>) =>
    setState((current) => ({ ...current, ...changes }));

  // The latest request, and the step a plan leads to. Results of older requests are dropped.
  const request = useRef<{
    id: number;
    kind: 'plan' | 'apply';
    next?: StepId;
    /** The screen a plan was made from, to go back to with the error if it fails. */
    from?: Screen;
  } | null>(null);
  const nextId = useRef(Date.now());
  const send = (
    kind: 'plan' | 'apply',
    payload: Record<string, unknown>,
    next?: StepId,
    from?: Screen,
  ) => {
    nextId.current += 1;
    request.current = { id: nextId.current, kind, next, from };
    postToPlugin(kind, {
      requestId: nextId.current,
      ...payload,
    });
  };

  // The updates to run, in release order.
  const migrationIds = (updates: string[]) =>
    (available ?? [])
      .filter(({ id }) => updates.includes(id))
      .map(({ id }) => id);

  // `chosen` is for an update chosen in this render, before the state has it.
  const plan = (
    notice?: string,
    from: Screen = state.screen,
    chosen: Pick<State, 'scope' | 'updates'> = state,
  ) => {
    // The last plan is dropped, so a plan that fails can't leave the old one to apply.
    update({
      screen: 'planning',
      plan: null,
      progress: null,
      error: undefined,
      notice,
    });
    send(
      'plan',
      {
        ...(chosen.scope.import && { config }),
        migrationIds: chosen.scope.update ? migrationIds(chosen.updates) : [],
      },
      'preview',
      from,
    );
  };

  // An update's card: on to the import if it needs a newer config, or straight to the preview.
  const choose = (migration: MigrationInfo, autoChosen = false) => {
    const chosen = {
      scope: { import: migration.needsImport, update: true },
      updates: [migration.id],
    };
    if (migration.needsImport) {
      update({ ...chosen, autoChosen, screen: 'import', error: undefined });
    } else {
      update({ ...chosen, autoChosen });
      plan(undefined, 'updates', chosen);
    }
  };

  // With one migration due there's nothing to choose, so it's chosen and the list is skipped. Only when the list first
  // loads: it's listed again after an Apply.
  const listed = useRef(false);
  const chooseOnly = useRef(choose);
  chooseOnly.current = choose;
  // Before paint, so the list doesn't flash when it's already loaded.
  useLayoutEffect(() => {
    if (mode !== 'update' || !available || listed.current) return;
    listed.current = true;
    const due = available.filter(isNeeded);
    if (due.length === 1) chooseOnly.current(due[0], true);
  }, [mode, available]);

  // The listener below is set up once, so it plans again through a ref, with the scope and config as they are now.
  const latest = useRef(plan);
  latest.current = plan;
  const planAgain = (notice: string) => latest.current(notice, 'preview');

  useEffect(
    () =>
      onPluginMessage((msg) => {
        const current = request.current;
        if (!('requestId' in msg) || msg.requestId !== current?.id) return;
        if (msg.type === 'progress') {
          update({
            progress: {
              step: msg.step,
              total: msg.total,
              label: msg.label,
              note: msg.note,
            },
          });
        } else if (msg.type === 'plan-result') {
          const back = current.from ?? 'preview';
          if (msg.status === 'error' || !msg.planId) {
            update({
              screen: back,
              error: `Couldn’t check the file: ${msg.message ?? 'Unknown error'}`,
            });
          } else if ((msg.blockers ?? []).length > 0) {
            update({ screen: back, error: (msg.blockers ?? []).join(' ') });
          } else {
            update({
              plan: {
                planId: msg.planId,
                warnings: msg.warnings ?? [],
                kept: msg.kept ?? [],
                changes: previewChanges(msg.changes ?? []),
                migrations: msg.migrations ?? [],
              },
              screen: 'preview',
            });
          }
        } else if (msg.type === 'apply-result') {
          if (msg.status === 'stale') {
            // Nothing was changed. Plan again, and show what would change now.
            planAgain(msg.message || 'The file has changed.');
            return;
          }
          const failed = msg.status !== 'success';
          update({
            screen: failed ? 'log' : 'done',
            result: {
              failed,
              message: msg.message,
              changes: msg.changes ?? [],
              warnings: msg.warnings ?? [],
              kept: msg.kept ?? [],
              timings: msg.timings ?? [],
              migrations: msg.migrations ?? [],
              savedVersion: msg.savedVersion,
            },
          });
          // Applied updates are recorded in the file, so the start view lists them again.
          postToPlugin('list-migrations');
        }
      }),
    [],
  );

  const { screen, scope, result } = state;
  // The list is a step unless it was skipped, or the user is back on it because the chosen migration couldn't be checked.
  const steps = wizardSteps({
    mode,
    scope,
    choose: !state.autoChosen || screen === 'updates',
  });
  // The step the screen belongs to: planning leads to the preview, and the log is part of done.
  const step: StepId =
    screen === 'planning' ? 'preview' : screen === 'log' ? 'done' : screen;
  // Only the steps where the user does something are counted: not updating the file, or done.
  const counted = countedSteps(steps);
  const position = { index: counted.indexOf(step) + 1, total: counted.length };
  // From the first step after a skipped list, back leads to the list, to choose another migration.
  const back =
    previousStep(steps, step) ??
    (state.autoChosen && step !== 'updates' ? 'updates' : undefined);
  const title = doneTitle(result, scope.import);

  return {
    state,
    step,
    /** Where the user is in the flow, e.g. `Step 2 of 3`. Not while the preview is prepared, which isn't a step. */
    count:
      screen === 'planning' || position.index === 0
        ? undefined
        : `Step ${position.index} of ${position.total}`,
    isFirstStep: position.index === 1,
    /** Whether going back leads to an earlier step, or out to the start view. */
    canGoBack: back !== undefined,
    /** The chosen migration's title, for the import step. */
    chosenTitle: available?.find(({ id }) => state.updates.includes(id))?.title,
    /** The outcome, for screen readers, once it's done or has stopped. */
    status:
      result && (screen === 'done' || screen === 'log')
        ? result.failed
          ? `The update stopped. ${result.message}`
          : `${title}.`
        : '',
    choose,
    // Back on the list, nothing is chosen, so the steps are counted as before a migration was chosen.
    goBack: () =>
      back
        ? update({
            screen: back,
            error: undefined,
            ...(back === 'updates' && {
              autoChosen: false,
              scope: initialScope(mode),
              updates: [],
            }),
          })
        : onExit(),
    /** From the import step: plans, or says to add a config first. */
    continueFromImport: () => {
      if (!config.trim()) {
        update({ error: 'Upload or paste your config first.' });
        return;
      }
      plan();
    },
    apply: () => {
      if (!state.plan) return;
      update({ screen: 'applying', progress: null });
      send('apply', { planId: state.plan.planId });
    },
    showLog: () => update({ screen: 'log' }),
    /** From the log: back to done, or out to the start view when the Apply stopped. */
    closeLog: () => (result?.failed ? onExit() : update({ screen: 'done' })),
    /** After an Apply that stopped: plans again from the file as it is now. */
    tryAgain: () =>
      plan(
        'Checked again from the file as it is now, so this shows only what’s left to change.',
      ),
  };
}

export type WizardApi = ReturnType<typeof useWizard>;
