// Updating a file, one step at a time. The steps depend on what the wizard was opened for (see wizard-steps.ts):
// choose a UI kit update, import the theme, answer the plan's questions, preview, apply, done. Nothing changes in the
// file until Apply, so going back only plans again.
//
// The plugin checks, plans and applies (see plugin/session.ts). Each request has an ID; only the latest one's result
// is used.

import {
  Alert,
  Button,
  Card,
  Checkbox,
  Fieldset,
  Heading,
  Paragraph,
  Radio,
} from '@digdir/designsystemet-react';
import {
  CheckmarkCircleFillIcon,
  PaletteIcon,
  RocketIcon,
} from '@navikt/aksel-icons';
import { useEffect, useId, useRef, useState } from 'react';
import {
  type Decisions,
  type Question,
  SKIP,
} from '../../plugin/engine/questions';
import type {
  ImportChange,
  MigrationInfo,
  MigrationSummary,
  Notification,
  Unfinished,
} from '../../types';
import { deletedSummary, previewChanges } from '../import-changes';
import { onPluginMessage, postToPlugin } from '../plugin-messages';
import {
  formatDate,
  initialScope,
  previousStep,
  STEP_TITLES,
  type StepId,
  updateStatus,
  type WizardMode,
  type WizardScope,
  wizardSteps,
} from '../wizard-steps';
import { FinishedView, importSummary } from './finished';
import { ImportView } from './import';
import { CopyLogButton, ImportLogView } from './import-log';
import { ImportingView, type Progress } from './importing';
import {
  MigrationSummaryView,
  NotFound,
  notFound,
  resultSummary,
} from './migrations';

/** The steps, and the screens between them: planning the preview, and the log of what changed. */
type Screen = StepId | 'planning' | 'log';

type Plan = {
  planId: string;
  warnings: string[];
  /** What the preview lists; see `previewChanges`. */
  changes: ImportChange[];
  questions: Question[];
  migrations: MigrationSummary[];
};

type Result = {
  failed: boolean;
  message: string;
  changes: ImportChange[];
  warnings: string[];
  timings: string[];
  migrations: MigrationSummary[];
  savedVersion?: string;
};

type State = {
  screen: Screen;
  scope: WizardScope;
  /** The chosen UI kit update's ID, in a list so the plan can take several. */
  updates: string[];
  /** The answers given so far, by question ID. Unanswered questions have their default. */
  decisions: Decisions;
  plan: Plan | null;
  progress: Progress | null;
  result: Result | null;
  /** Why the last plan couldn't be made, shown on the step it was made from. */
  error?: string;
  /** Shown with the preview, e.g. that the file changed since the last one. */
  notice?: string;
};

// The names of the kinds of questions, as headings on the decisions step, in the order they're shown.
const QUESTION_KINDS: Record<string, string> = {
  'mode-renamed': 'Modes the config doesn’t have',
  'extra-mode': 'Your own modes',
  'type-conflict': 'Variables with another type',
  'extra-variables': 'Your own variables',
  'extra-styles': 'Your own styles',
  'missing-page': 'UI kit pages not found',
  'several-pages': 'UI kit pages found more than once',
  'missing-component': 'UI kit components not found',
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
    decisions: {},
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
    /** For a plan: the IDs of the questions the user has seen, so new ones are asked before the preview. */
    asked?: string[];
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
    decisions: Decisions,
    next: StepId,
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
        decisions,
      },
      next,
      from,
    );
    if (request.current) {
      request.current.asked = (state.plan?.questions ?? []).map(({ id }) => id);
    }
  };

  // An update's card: on to the import if it needs a newer config, or straight to the preview.
  const choose = (migration: MigrationInfo) => {
    const chosen = {
      scope: { import: migration.needsImport, update: true },
      updates: [migration.id],
    };
    if (migration.needsImport) {
      update({ ...chosen, screen: 'import', error: undefined });
    } else {
      update(chosen);
      plan(state.decisions, 'decisions', undefined, 'updates', chosen);
    }
  };

  // The listener below is set up once, so it plans again through a ref, with the scope, config and answers as they
  // are now.
  const latest = useRef({ plan, decisions: state.decisions });
  latest.current = { plan, decisions: state.decisions };
  const planAgain = (notice: string) =>
    latest.current.plan(latest.current.decisions, 'preview', notice, 'preview');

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
            const migrations = msg.migrations ?? [];
            const questions = [
              ...(msg.questions ?? []),
              ...migrations.flatMap((summary) => summary.questions ?? []),
            ];
            // Questions the user hasn't seen are asked before the preview, e.g. ones an answer raised about the
            // components on a page the user chose.
            const fresh = questions.some(
              ({ id }) => !current.asked?.includes(id),
            );
            const raised = fresh && current.from === 'decisions';
            update({
              ...(raised && {
                notice:
                  'Your answers raised new questions. Check them, and continue.',
              }),
              plan: {
                planId: msg.planId,
                warnings: msg.warnings ?? [],
                changes: previewChanges(msg.changes ?? []),
                questions,
                migrations,
              },
              // Going forward, questions are asked first; answering them leads to the preview.
              screen:
                (current.next === 'decisions' && questions.length > 0) || fresh
                  ? 'decisions'
                  : 'preview',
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

  const { screen, scope, decisions, result } = state;
  const questions = state.plan?.questions ?? [];
  const steps = wizardSteps({
    mode,
    scope,
    hasQuestions: questions.length > 0,
  });
  // The step the screen belongs to: planning leads to the preview, and the log is part of done.
  const step: StepId =
    screen === 'planning' ? 'preview' : screen === 'log' ? 'done' : screen;
  const position = { index: steps.indexOf(step) + 1, total: steps.length };
  // Where the user is in the flow, in the footer, so it stays in view when the step scrolls. Not while the preview
  // is prepared, which isn't a step.
  const count =
    screen === 'planning'
      ? undefined
      : `Step ${position.index} of ${position.total}`;
  const back = previousStep(steps, step);
  // The UI kit updates that stopped with an error when applied, e.g. a page that was deleted. The rest were applied.
  const couldntRun = (result?.migrations ?? []).flatMap(({ title, error }) =>
    error ? [title] : [],
  );

  const footer = (() => {
    const goBack = (
      <Button
        data-color='accent'
        variant='tertiary'
        onClick={() =>
          back ? update({ screen: back, error: undefined }) : onExit()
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
            <div className='footer-actions'>
              <Button
                data-color='accent'
                onClick={() => {
                  if (!config.trim()) {
                    update({ error: 'Upload or paste your config first.' });
                    return;
                  }
                  plan(decisions, 'decisions');
                }}
              >
                Continue
              </Button>
            </div>
          </>
        );
      case 'updates':
        return goBack;
      case 'decisions':
        return (
          <>
            {goBack}
            <div className='footer-actions'>
              <Button
                data-color='accent'
                onClick={() => plan(decisions, 'preview')}
              >
                Continue
              </Button>
            </div>
          </>
        );
      case 'preview':
        return (
          <>
            {goBack}
            <div className='footer-actions'>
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
              {result?.failed ? 'Back to start' : 'Start over'}
            </Button>
            {result && (
              <div className='footer-actions'>
                <CopyLogButton
                  notifications={notifications(result, showTimings)}
                  changes={result.changes}
                />
                {result.failed && (
                  <Button
                    data-color='accent'
                    onClick={() =>
                      plan(
                        decisions,
                        'preview',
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
        <span className='ds-sr-only'>{count}: </span>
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
          <div className='wizard-view'>
            {header}
            {mode === 'update' && (
              <Paragraph>
                This migration uses variables from a newer config. Import your
                config first. It’s applied together with the migration.
              </Paragraph>
            )}
            <ImportView value={config} onChange={onConfigChange} />
          </div>
        );
      case 'updates':
        return (
          <div className='wizard-view'>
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
      case 'decisions':
        return (
          <div className='wizard-view'>
            {header}
            <Paragraph>
              Nothing is changed until you apply. Each question already has the
              safe answer chosen.
            </Paragraph>
            {state.notice && <Alert data-color='warning'>{state.notice}</Alert>}
            {Object.keys(QUESTION_KINDS)
              .filter((kind) => questions.some((q) => q.kind === kind))
              .map((kind) => (
                <section key={kind} className='wizard-questions'>
                  <Heading level={3} data-size='xs'>
                    {QUESTION_KINDS[kind]}
                  </Heading>
                  {questions
                    .filter((question) => question.kind === kind)
                    .map((question) => (
                      <QuestionView
                        key={question.id}
                        question={question}
                        answer={decisions[question.id] ?? question.default}
                        onAnswer={(answer) =>
                          update({
                            decisions: { ...decisions, [question.id]: answer },
                          })
                        }
                      />
                    ))}
                </section>
              ))}
          </div>
        );
      case 'preview':
        return (
          <div className='wizard-view'>
            {header}
            <Paragraph>Nothing has changed yet.</Paragraph>
            {state.notice && <Alert data-color='warning'>{state.notice}</Alert>}
            {state.plan && (
              <PreviewSummary imported={scope.import} plan={state.plan} />
            )}
            {scope.import && state.plan && (
              <WizardPart
                kind='import'
                summary={importTotal(state.plan.changes)}
              >
                <ImportLogView
                  title={null}
                  notifications={warningNotifications(state.plan.warnings)}
                  changes={state.plan.changes}
                />
              </WizardPart>
            )}
            {state.plan && state.plan.migrations.length > 0 && (
              <WizardPart
                kind='update'
                summary={updatesTotal(state.plan.migrations)}
              >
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
            title={
              couldntRun.length === 0
                ? 'Your file is updated'
                : scope.import || couldntRun.length < result.migrations.length
                  ? 'Your file is partly updated'
                  : 'Your file wasn’t updated'
            }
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
          >
            <section className='finished-section'>
              <Heading level={3} data-size='xs'>
                Next steps
              </Heading>
              <ul className='detail-list'>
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
            {result.savedVersion && (
              <section className='finished-section'>
                <Heading level={3} data-size='xs'>
                  Going back
                </Heading>
                <Paragraph data-size='sm'>
                  The file as it was before is saved as “{result.savedVersion}
                  ”. Restore it under File → Show version history.
                  {!scope.import &&
                    ' Undo in Figma also takes back the whole migration.'}
                </Paragraph>
              </section>
            )}
          </FinishedView>
        ) : (
          <span />
        );
      case 'log':
        return result ? (
          <div className='wizard-view'>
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
              <WizardPart
                kind='update'
                summary={resultSummary(result.migrations)}
              >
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
        : 'Your file is updated.'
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
    <div className='migration-list'>
      {available.map((migration) => (
        <Card key={migration.id} asChild className='migration-card'>
          <button type='button' onClick={() => onChoose(migration)}>
            <Heading level={3} data-size='xs'>
              {migration.title}
            </Heading>
            <Paragraph data-size='sm'>{migration.description}</Paragraph>
            {migration.appliedAt ? (
              <Paragraph
                data-size='sm'
                data-color='success'
                className='migration-status migration-status--applied'
              >
                <CheckmarkCircleFillIcon aria-hidden />
                {updateStatus(migration, formatDate)}
              </Paragraph>
            ) : (
              <Paragraph data-size='sm' className='migration-status'>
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
 * The preview in short, before its details: how much changes in each part, then what to check first, i.e. what's
 * deleted, what can't run, and what wasn't found.
 */
function PreviewSummary({
  imported,
  plan,
}: {
  imported: boolean;
  plan: Plan;
}): React.JSX.Element {
  const { changes, migrations } = plan;
  const totals = [
    imported && { name: PARTS.import.title, text: importTotal(changes) },
    migrations.length > 0 && {
      name: PARTS.update.title,
      text: updatesTotal(migrations),
    },
  ].filter((total) => total !== false);
  const deleted = imported ? deletedSummary(changes) : [];
  const cantRun = migrations.flatMap(({ title, error }) =>
    error ? [`${title}: ${error}`] : [],
  );
  const missing = notFound(migrations).length;

  return (
    <section className='preview-summary' aria-label='Summary'>
      <ul className='preview-totals'>
        {totals.map(({ name, text }) => (
          <li key={name}>
            <span className='preview-total-name'>{name}:</span> {text}
          </li>
        ))}
      </ul>
      {(deleted.length > 0 || cantRun.length > 0 || missing > 0) && (
        <Alert data-color='warning'>
          <span className='alert-title'>Check these first</span>
          {deleted.length > 0 && (
            <>
              <Paragraph data-size='sm'>
                Deleted. Layers that use them lose them.
              </Paragraph>
              <ul className='detail-list'>
                {deleted.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </>
          )}
          {(cantRun.length > 0 || missing > 0) && (
            <ul className='detail-list'>
              {cantRun.map((line) => (
                <li key={line}>{line}</li>
              ))}
              {missing > 0 && (
                <li>
                  UI kit: {missing} not found, listed under the components
                  below.
                </li>
              )}
            </ul>
          )}
        </Alert>
      )}
    </section>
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

/** What the UI kit updates will change in short, e.g. `977 changes to 57 components on 25 pages`. */
const updatesTotal = (migrations: MigrationSummary[]): string =>
  migrations.some((summary) => !summary.error && summary.total > 0)
    ? resultSummary(migrations)
    : 'Nothing to change';

/**
 * One part of the work in the preview and the log: the import, or the UI kit updates. A line above, and a heading with
 * the part's icon and total, set the parts apart, as each can be long.
 */
function WizardPart({
  kind,
  summary,
  children,
}: {
  kind: keyof typeof PARTS;
  summary: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const headingId = useId();
  const { title, icon } = PARTS[kind];
  return (
    <section className='wizard-part' aria-labelledby={headingId}>
      <div className='wizard-part-header'>
        <span aria-hidden className='wizard-part-icon' data-color='accent'>
          {icon}
        </span>
        <div className='wizard-part-title'>
          <Heading id={headingId} level={3} data-size='xs'>
            {title}
          </Heading>
          <Paragraph data-size='sm' className='wizard-part-summary'>
            {summary}
          </Paragraph>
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
        <section className='migration-summary'>
          <Heading level={4} data-size='2xs'>
            What to check
          </Heading>
          <ul className='detail-list'>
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
    <Alert data-color='warning' className='wizard-unfinished'>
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

/**
 * One question: radio buttons for one answer, or checkboxes for several. A "skip" option isn't shown as a
 * checkbox; ticking nothing skips.
 */
function QuestionView({
  question,
  answer,
  onAnswer,
}: {
  question: Question;
  answer: string[];
  onAnswer: (answer: string[]) => void;
}): React.JSX.Element {
  if (!question.multiple) {
    return (
      <Fieldset>
        <Fieldset.Legend data-size='sm'>{question.title}</Fieldset.Legend>
        {question.options.map((option) => (
          <Radio
            key={option.value}
            data-size='sm'
            name={question.id}
            label={option.label}
            value={option.value}
            checked={answer[0] === option.value}
            onChange={() => onAnswer([option.value])}
          />
        ))}
      </Fieldset>
    );
  }
  const canSkip = question.options.some((option) => option.value === SKIP);
  const chosen = answer.filter((value) => value !== SKIP);
  return (
    <Fieldset>
      <Fieldset.Legend data-size='sm'>{question.title}</Fieldset.Legend>
      {question.options
        .filter((option) => option.value !== SKIP)
        .map((option) => (
          <Checkbox
            key={option.value}
            data-size='sm'
            label={option.label}
            value={option.value}
            checked={chosen.includes(option.value)}
            onChange={(event) => {
              const next = event.target.checked
                ? [...chosen, option.value]
                : chosen.filter((value) => value !== option.value);
              onAnswer(next.length === 0 && canSkip ? [SKIP] : next);
            }}
          />
        ))}
    </Fieldset>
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

/** The result's error, warnings, and the timings when they're shown. */
function notifications(result: Result, showTimings: boolean): Notification[] {
  return [
    ...(result.failed
      ? [{ kind: 'error' as const, text: result.message }]
      : []),
    ...warningNotifications(result.warnings),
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
      <footer className='wizard-footer'>
        {footer}
        {count && (
          <Paragraph data-size='sm' className='wizard-footer-step' aria-hidden>
            {count}
          </Paragraph>
        )}
      </footer>
    </>
  );
}
