// Updating a file, one step at a time. The steps depend on what the wizard was opened for (see wizard-steps.ts):
// choose a UI kit update, import the theme, preview, apply, done. Nothing changes in the file until Apply, so going
// back only plans again. The plan's questions aren't shown: each has the safe answer chosen, and that's what's applied.
//
// The plugin checks, plans and applies (see plugin/session.ts). Each request has an ID; only the latest one's result
// is used.

import {
  Alert,
  Button,
  Card,
  Heading,
  Paragraph,
} from '@digdir/designsystemet-react';
import {
  CheckmarkCircleFillIcon,
  PaletteIcon,
  RocketIcon,
} from '@navikt/aksel-icons';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { version } from '../../../../package.json';
import type {
  ImportChange,
  MigrationInfo,
  MigrationSummary,
  Notification,
  Unfinished,
} from '../../../types';
import { formatLog } from '../../copy-log';
import { deletedSummary, previewChanges } from '../../import-changes';
import layout from '../../layout.module.css';
import { onPluginMessage, postToPlugin } from '../../plugin-messages';
import shared from '../../shared.module.css';
import {
  countedSteps,
  formatDate,
  initialScope,
  isNeeded,
  previousStep,
  STEP_TITLES,
  type StepId,
  updateStatus,
  type WizardMode,
  type WizardScope,
  wizardSteps,
} from '../../wizard-steps';
import { FinishedView, importSummary } from '../finished/finished';
import { ImportView } from '../import/import';
import { CopyLogButton, ImportLogView } from '../import-log/import-log';
import { ImportingView, type Progress } from '../importing/importing';
import {
  MigrationSummaryView,
  NotFound,
  notFound,
  resultSummary,
} from '../migrations/migrations';
import classes from './wizard.module.css';

/** A step's view: the app's scrolling view, with the wizard's spacing. */
const viewClass = `${layout.view} ${classes.view}`;

/** The steps, and the screens between them: planning the preview, and the log of what changed. */
type Screen = StepId | 'planning' | 'log';

type Plan = {
  planId: string;
  warnings: string[];
  /** What the user made that the import keeps; see `keptNotification`. */
  kept: string[];
  /** What the preview lists; see `previewChanges`. */
  changes: ImportChange[];
  migrations: MigrationSummary[];
};

type Result = {
  failed: boolean;
  message: string;
  changes: ImportChange[];
  warnings: string[];
  kept: string[];
  timings: string[];
  migrations: MigrationSummary[];
  savedVersion?: string;
};

type State = {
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

/**
 * The flow's state and views. App shows `main` in its main area and `footer` in its footer, and `onExit` leads back
 * to the start view. The Wizard component below lays them out.
 */
export function useWizard({
  mode,
  available,
  listError,
  unfinished,
  onDismissUnfinished,
  config,
  onConfigChange,
  onExit,
  showTimings,
}: {
  mode: WizardMode;
  /** The UI kit updates, from the plugin, or null until it has listed them. */
  available: MigrationInfo[] | null;
  /** Why the migrations couldn't be listed, if they couldn't. */
  listError?: string;
  /** An Apply in this file that didn't finish, shown on the first step until it's dismissed or another finishes. */
  unfinished?: Unfinished;
  onDismissUnfinished: () => void;
  config: string;
  onConfigChange: (config: string) => void;
  onExit: () => void;
  showTimings: boolean;
}): {
  main: React.JSX.Element;
  footer: React.JSX.Element;
  /** Where the user is in the flow, e.g. `Step 2 of 6`, shown in the footer. */
  count?: string;
  /** The outcome, for screen readers, once it's done or has stopped. */
  status: string;
} {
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
    update({ screen: 'planning', progress: null, error: undefined, notice });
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
  const chosenTitle = available?.find(({ id }) =>
    state.updates.includes(id),
  )?.title;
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
  // Where the user is in the flow, in the footer, so it stays in view when the step scrolls. Not while the preview
  // is prepared, which isn't a step.
  const count =
    screen === 'planning' || position.index === 0
      ? undefined
      : `Step ${position.index} of ${position.total}`;
  // From the first step after a skipped list, back leads to the list, to choose another migration.
  const back =
    previousStep(steps, step) ??
    (state.autoChosen && step !== 'updates' ? 'updates' : undefined);
  // The UI kit updates that stopped with an error when applied, e.g. a page that was deleted. The rest were applied.
  const couldntRun = (result?.migrations ?? []).flatMap(({ title, error }) =>
    error ? [title] : [],
  );
  const doneTitle =
    couldntRun.length === 0
      ? 'Your file is updated'
      : scope.import || couldntRun.length < (result?.migrations.length ?? 0)
        ? 'Your file is partly updated'
        : 'Your file wasn’t updated';

  const footer = (() => {
    const goBack = (
      <Button
        data-color='accent'
        variant='tertiary'
        onClick={() =>
          back
            ? update({
                screen: back,
                error: undefined,
                ...(back === 'updates' && { autoChosen: false }),
              })
            : onExit()
        }
      >
        {back ? 'Go back' : 'Back to start'}
      </Button>
    );
    switch (screen) {
      case 'import':
        return (
          <>
            {goBack}
            <div className={layout.footerActions}>
              <Button
                data-color='accent'
                onClick={() => {
                  if (!config.trim()) {
                    update({ error: 'Upload or paste your config first.' });
                    return;
                  }
                  plan();
                }}
              >
                Continue
              </Button>
            </div>
          </>
        );
      case 'updates':
        return goBack;
      case 'preview':
        return (
          <>
            {goBack}
            <div className={layout.footerActions}>
              <Button
                data-color='accent'
                onClick={() => {
                  if (!state.plan) return;
                  update({ screen: 'applying', progress: null });
                  send('apply', { planId: state.plan.planId });
                }}
              >
                Apply changes
              </Button>
            </div>
          </>
        );
      case 'done':
        return (
          <Button data-color='accent' variant='tertiary' onClick={onExit}>
            Back to start
          </Button>
        );
      case 'log':
        return (
          <>
            <Button
              data-color='accent'
              variant='tertiary'
              onClick={() =>
                result?.failed ? onExit() : update({ screen: 'done' })
              }
            >
              {result?.failed ? 'Back to start' : 'Go back'}
            </Button>
            {result && (
              <div className={layout.footerActions}>
                <CopyLogButton
                  log={() =>
                    formatLog({
                      version,
                      notifications: notifications(result, false),
                      kept: result.kept,
                      imported: scope.import,
                      changes: result.changes,
                      migrations: result.migrations,
                    })
                  }
                />
                {result.failed && (
                  <Button
                    data-color='accent'
                    onClick={() =>
                      plan(
                        'Checked again from the file as it is now, so this shows only what’s left to change.',
                      )
                    }
                  >
                    Try again
                  </Button>
                )}
              </div>
            )}
          </>
        );
      default:
        return <span />;
    }
  })();

  // The heading of a step, with where it is in the flow. The first step also says if the last Apply didn't finish.
  const header = (
    <>
      <Heading level={2} data-size='sm'>
        {/* The footer's count is hidden from screen readers, so the heading says it. */}
        {count && <span className='ds-sr-only'>{count}: </span>}
        {STEP_TITLES[step]}
      </Heading>
      {position.index === 1 && unfinished && (
        <UnfinishedWarning
          unfinished={unfinished}
          onDismiss={onDismissUnfinished}
        />
      )}
      {state.error && <Alert data-color='danger'>{state.error}</Alert>}
    </>
  );

  const main = (() => {
    switch (screen) {
      case 'import':
        return (
          <div className={viewClass}>
            {header}
            {mode === 'update' && (
              <Paragraph>
                {chosenTitle ? `“${chosenTitle}”` : 'This migration'} uses
                variables from a newer config. Add your config, and it’s
                imported together with the migration.
              </Paragraph>
            )}
            <ImportView value={config} onChange={onConfigChange} />
          </div>
        );
      case 'updates':
        return (
          <div className={viewClass}>
            {header}
            <Paragraph>
              A migration changes which variables the UI kit’s components use,
              to match a release of the UI kit. You see what changes before
              anything is applied.
            </Paragraph>
            {listError ? (
              <Alert data-color='danger'>
                Couldn’t list the migrations: {listError}
              </Alert>
            ) : !available ? (
              <ImportingView title='Loading migrations' progress={null} />
            ) : available.length > 0 ? (
              <MigrationList available={available} onChoose={choose} />
            ) : (
              <Paragraph>There are no migrations yet.</Paragraph>
            )}
          </div>
        );
      case 'planning':
        return (
          <ImportingView
            title='Preparing the preview'
            progress={state.progress}
            hint='Nothing in the file changes yet.'
          />
        );
      case 'applying':
        return (
          <ImportingView
            title='Updating the file'
            progress={state.progress}
            hint='Keep this window open until it’s done.'
          />
        );
      case 'preview':
        return (
          <div className={viewClass}>
            {header}
            <Paragraph>Nothing has changed yet.</Paragraph>
            {state.notice && <Alert data-color='warning'>{state.notice}</Alert>}
            {state.plan && (
              <CheckFirst imported={scope.import} plan={state.plan} />
            )}
            {scope.import && state.plan && (
              <WizardPart
                kind='import'
                summary={importTotal(state.plan.changes)}
              >
                {mode === 'update' && (
                  <Paragraph data-size='sm'>
                    Part of the migration: it uses variables from your config,
                    so your config is imported first. Both are applied together.
                  </Paragraph>
                )}
                <ImportLogView
                  title={null}
                  notifications={[
                    ...warningNotifications(state.plan.warnings),
                    ...keptNotification(state.plan.kept),
                  ]}
                  changes={state.plan.changes}
                />
              </WizardPart>
            )}
            {state.plan && state.plan.migrations.length > 0 && (
              <WizardPart kind='update'>
                {state.plan.migrations.map((summary) => (
                  <MigrationSummaryView
                    key={summary.id}
                    summary={summary}
                    done={false}
                  />
                ))}
                <NotFound warnings={notFound(state.plan.migrations)} />
              </WizardPart>
            )}
          </div>
        );
      case 'done':
        return result ? (
          <FinishedView
            title={doneTitle}
            message={[
              scope.import && 'Your variables and styles match your config.',
              result.migrations.length > 0 &&
                (couldntRun.length === 0
                  ? 'The UI kit’s components are up to date.'
                  : `${couldntRun.length === 1 ? 'A migration' : 'Some migrations'} couldn’t run: ${couldntRun.join(', ')}. See what has changed for why.`),
            ]
              .filter(Boolean)
              .join(' ')}
            summary={doneSummary(scope.import, result)}
            warning={result.warnings.length > 0 || couldntRun.length > 0}
            onShowLog={() => update({ screen: 'log' })}
            restorePoint={
              result.savedVersion && (
                <Alert data-color='info' className={classes.restore}>
                  <span className={shared.alertTitle}>
                    Saved before the changes as “{result.savedVersion}”
                  </span>
                  <Paragraph data-size='sm'>
                    To go back, restore it under File → Show version history.
                    {!scope.import &&
                      ' Undo in Figma also takes back the whole migration.'}
                  </Paragraph>
                </Alert>
              )
            }
          >
            <section className={classes.nextSteps}>
              <Heading level={3} data-size='xs'>
                Next steps
              </Heading>
              <ul className={shared.detailList}>
                <li>
                  Check a few{' '}
                  {result.migrations.length > 0 ? 'components' : 'layers'} that
                  use your colors, in Light and Dark.
                </li>
                <li>
                  If this file is a library, publish it, so the files that use
                  it get the changes.
                </li>
              </ul>
            </section>
          </FinishedView>
        ) : (
          <span />
        );
      case 'log':
        return result ? (
          <div className={viewClass}>
            {state.error && <Alert data-color='danger'>{state.error}</Alert>}
            <Heading level={2} data-size='sm'>
              {result.failed ? 'The update stopped' : 'What changed'}
            </Heading>
            {scope.import ? (
              <WizardPart
                kind='import'
                summary={importSummary(
                  result.changes.length,
                  result.warnings.length,
                )}
              >
                <ImportLogView
                  title={null}
                  notifications={notifications(result, showTimings)}
                  changes={result.changes}
                  failed={result.failed}
                />
              </WizardPart>
            ) : (
              result.failed && (
                <ImportLogView
                  title={null}
                  notifications={notifications(result, showTimings)}
                  changes={result.changes}
                  failed={result.failed}
                />
              )
            )}
            {result.migrations.length > 0 && (
              <WizardPart kind='update'>
                <UpdatesLog migrations={result.migrations} />
              </WizardPart>
            )}
          </div>
        ) : (
          <span />
        );
    }
  })();

  // The outcome, for screen readers.
  const status =
    result && (screen === 'done' || screen === 'log')
      ? result.failed
        ? `The update stopped. ${result.message}`
        : `${doneTitle}.`
      : '';

  return { main, footer, count, status };
}

/** The UI kit updates as cards, oldest first, each with its status in this file. Choosing one goes on with it. */
function MigrationList({
  available,
  onChoose,
}: {
  available: MigrationInfo[];
  onChoose: (migration: MigrationInfo) => void;
}): React.JSX.Element {
  return (
    <div className={classes.migrationList}>
      {available.map((migration) => (
        <Card key={migration.id} asChild className={classes.migrationCard}>
          <button type='button' onClick={() => onChoose(migration)}>
            <Heading level={3} data-size='xs'>
              {migration.title}
            </Heading>
            <Paragraph data-size='sm'>{migration.description}</Paragraph>
            {migration.appliedAt ? (
              <Paragraph
                data-size='sm'
                data-color='success'
                className={classes.migrationApplied}
              >
                <CheckmarkCircleFillIcon aria-hidden />
                {updateStatus(migration, formatDate)}
              </Paragraph>
            ) : (
              <Paragraph data-size='sm' className={classes.migrationStatus}>
                {updateStatus(migration, formatDate)}
              </Paragraph>
            )}
          </button>
        </Card>
      ))}
    </div>
  );
}

/**
 * What to check first in the preview, before its details: what the import deletes, and migrations that can't run.
 * The totals are in the parts below: the import's under its heading, each migration's on its card.
 */
function CheckFirst({
  imported,
  plan,
}: {
  imported: boolean;
  plan: Plan;
}): React.JSX.Element | null {
  const deleted = imported ? deletedSummary(plan.changes) : [];
  const cantRun = plan.migrations.flatMap(({ title, error }) =>
    error ? [`${title}: ${error}`] : [],
  );
  if (deleted.length === 0 && cantRun.length === 0) return null;

  return (
    <Alert data-color='warning'>
      <span className={shared.alertTitle}>Before you apply</span>
      {deleted.length > 0 && (
        <ul className={shared.detailList}>
          {deleted.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {cantRun.length > 0 && (
        <ul className={shared.detailList}>
          {cantRun.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </Alert>
  );
}

/** The parts of the work, as on the start view: the same name and icon, so each part is easy to find. */
const PARTS = {
  import: { title: 'Import', icon: <PaletteIcon /> },
  update: { title: 'Migrations', icon: <RocketIcon /> },
} as const;

/** What the import will change in short, e.g. `93 changes`. */
const importTotal = (changes: ImportChange[]): string =>
  changes.length === 0
    ? 'Nothing to change'
    : `${changes.length.toLocaleString('en')} ${changes.length === 1 ? 'change' : 'changes'}`;

/**
 * One part of the work in the preview and the log: the import, or the migrations. A line above, and a heading with
 * the part's icon, set the parts apart, as each can be long. The import's total is under its heading; each migration
 * has its own on its card.
 */
function WizardPart({
  kind,
  summary,
  children,
}: {
  kind: keyof typeof PARTS;
  summary?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const headingId = useId();
  const { title, icon } = PARTS[kind];
  return (
    <section className={classes.part} aria-labelledby={headingId}>
      <div className={classes.partHeader}>
        <span aria-hidden className={classes.partIcon} data-color='accent'>
          {icon}
        </span>
        <div className={classes.partTitle}>
          <Heading id={headingId} level={3} data-size='xs'>
            {title}
          </Heading>
          {summary && (
            <Paragraph data-size='sm' className={classes.partSummary}>
              {summary}
            </Paragraph>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

/** The UI kit updates in the log: what to check, then each update's changes. */
function UpdatesLog({
  migrations,
}: {
  migrations: MigrationSummary[];
}): React.JSX.Element {
  return (
    <>
      {migrations.some((summary) => !summary.error && summary.total > 0) && (
        <section className={classes.whatToCheck}>
          <Heading level={4} data-size='2xs'>
            What to check
          </Heading>
          <ul className={shared.detailList}>
            <li>Open the pages below, and check the components.</li>
            <li>
              Set a Color mode on an instance of one of them. It now follows
              that color.
            </li>
            <li>
              If this file is a library, publish it, so the files that use it
              get the changes.
            </li>
          </ul>
        </section>
      )}
      {migrations.map((summary) => (
        <MigrationSummaryView key={summary.id} summary={summary} done />
      ))}
      <NotFound warnings={notFound(migrations)} />
    </>
  );
}

/** What changed in short, for the done step's card. Each part is named when both ran. */
function doneSummary(imported: boolean, result: Result): string {
  const parts = [
    imported && {
      name: 'Variables and styles',
      text: importSummary(result.changes.length, result.warnings.length),
    },
    result.migrations.length > 0 && {
      name: 'UI kit',
      text: resultSummary(result.migrations),
    },
  ].filter((part) => part !== false);
  return parts.length > 1
    ? parts.map(({ name, text }) => `${name}: ${text}.`).join(' ')
    : (parts[0]?.text ?? '');
}

/** Says the last Apply didn't finish, how to go back, and that going on shows only what's left. */
function UnfinishedWarning({
  unfinished,
  onDismiss,
}: {
  unfinished: Unfinished;
  onDismiss: () => void;
}): React.JSX.Element {
  const started = formatDate(unfinished.startedAt, true);
  return (
    <Alert data-color='warning' className={classes.unfinished}>
      <Heading level={2} data-size='xs'>
        The last update didn’t finish
      </Heading>
      <Paragraph data-size='sm'>
        It started {started}, and stopped before it was done, e.g. because Figma
        was closed. Some changes may be missing.
      </Paragraph>
      <Paragraph data-size='sm'>
        {unfinished.savedVersion
          ? `To go back, restore “${unfinished.savedVersion}” under File → Show version history. `
          : ''}
        To finish it, continue: the plugin checks the file as it is now, and the
        preview shows what’s left.
      </Paragraph>
      <Button data-size='sm' variant='secondary' onClick={onDismiss}>
        Don’t show again
      </Button>
    </Alert>
  );
}

const warningNotifications = (warnings: string[]): Notification[] =>
  warnings.length > 0
    ? [
        {
          kind: 'warning',
          text: `${warnings.length} ${warnings.length === 1 ? 'warning' : 'warnings'}:`,
          details: warnings,
        },
      ]
    : [];

/**
 * What the import kept of the user's own, though it isn't in the config. Information, not a warning, as keeping
 * them is what it should do; shown folded under the changes.
 */
const keptNotification = (kept: string[]): Notification[] =>
  kept.length > 0
    ? [
        {
          kind: 'info',
          text: `Kept, as you made them (${kept.length})`,
          details: kept,
        },
      ]
    : [];

/** The result's error, warnings, what was kept, and the timings when they're shown. */
function notifications(result: Result, showTimings: boolean): Notification[] {
  return [
    ...(result.failed
      ? [{ kind: 'error' as const, text: result.message }]
      : []),
    ...warningNotifications(result.warnings),
    ...keptNotification(result.kept),
    ...(showTimings && result.timings.length > 0
      ? [
          {
            kind: 'info' as const,
            text: 'Timings, for debugging',
            details: result.timings,
          },
        ]
      : []),
  ];
}

/** The flow as App's main area and footer. Give it a new `key` to start it over. */
export function Wizard(
  props: Parameters<typeof useWizard>[0],
): React.JSX.Element {
  const { main, footer, count, status } = useWizard(props);
  return (
    <>
      <main>{main}</main>
      {/* Stays mounted across steps, so screen readers announce the outcome when the step changes. */}
      <div className='ds-sr-only' role='status'>
        {status}
      </div>
      <footer className={layout.stepsFooter}>
        {footer}
        {count && (
          <Paragraph data-size='sm' className={layout.footerStep} aria-hidden>
            {count}
          </Paragraph>
        )}
      </footer>
    </>
  );
}
