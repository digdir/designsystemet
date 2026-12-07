// Updating a file, one step at a time. The steps depend on what the wizard was opened for and what the file needs
// (see wizard-steps.ts): check the file, import the theme, choose UI kit updates, answer the plan's questions,
// preview, apply, done. Nothing changes in the file until Apply, so going back only plans again.
//
// The plugin checks, plans and applies (see plugin/session.ts). Each request has an ID; only the latest one's result
// is used.

import {
  Alert,
  Button,
  Checkbox,
  Fieldset,
  Heading,
  Paragraph,
  Radio,
} from '@digdir/designsystemet-react';
import { PaletteIcon, RocketIcon } from '@navikt/aksel-icons';
import { useEffect, useId, useRef, useState } from 'react';
import {
  type Decisions,
  type Question,
  SKIP,
} from '../../plugin/engine/questions';
import type {
  ImportChange,
  LastImport,
  MigrationInfo,
  MigrationSummary,
  Notification,
  Unfinished,
} from '../../types';
import { deletedSummary, previewChanges } from '../import-changes';
import { onPluginMessage, postToPlugin } from '../plugin-messages';
import {
  fileNeeds,
  formatDate,
  initialScope,
  isNeeded,
  previousStep,
  STEP_TITLES,
  type StepId,
  sortUpdates,
  type ThemeCheck,
  updateStatus,
  type WizardMode,
  type WizardScope,
  wizardSteps,
} from '../wizard-steps';
import { FinishedView, importSummary } from './finished';
import { ImportView } from './import';
import { CopyLogButton, ImportLogView } from './import-log';
import { ImportingView, type Progress } from './importing';
import { KeptConfigCard } from './kept-config';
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
  /** The UI kit updates chosen, by ID. Null until the plugin has listed them, then the ones the file needs. */
  updates: string[] | null;
  /** The check of the theme against the config kept in the file. Null until it's done. */
  themeCheck: ThemeCheck | null;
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
  hasTheme,
  unfinished,
  onDismissUnfinished,
  lastImport,
  config,
  onConfigChange,
  onExit,
  showTimings,
}: {
  mode: WizardMode;
  /** The UI kit updates, from the plugin, or null until it has listed them. */
  available: MigrationInfo[] | null;
  /** Whether the file has a theme's variables, or null until the plugin has said. */
  hasTheme: boolean | null;
  /** An Apply in this file that didn't finish, shown on the first step until it's dismissed or another finishes. */
  unfinished?: Unfinished;
  onDismissUnfinished: () => void;
  /** The last import's config, kept in the file. Filled in when there's no config yet, and checked against. */
  lastImport?: LastImport;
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
    screen:
      mode === 'file' ? 'check' : mode === 'import' ? 'import' : 'updates',
    scope: initialScope(mode),
    updates: null,
    themeCheck: mode === 'file' ? null : { kind: 'none' },
    decisions: {},
    plan: null,
    progress: null,
    result: null,
  });
  const update = (changes: Partial<State>) =>
    setState((current) => ({ ...current, ...changes }));

  // The config from the last import, once the plugin has sent it, when none is given yet. Only once, so a config the
  // user cleared stays cleared.
  const filled = useRef(false);
  useEffect(() => {
    if (filled.current || !lastImport) return;
    filled.current = true;
    if (!config.trim()) onConfigChange(lastImport.config);
  }, [lastImport, config, onConfigChange]);

  // The updates the file needs are chosen once the plugin has listed them. Later lists, e.g. when the plugin window
  // gets focus again, keep the user's choice.
  useEffect(() => {
    if (available && state.updates === null) {
      update({ updates: available.filter(isNeeded).map(({ id }) => id) });
    }
  }, [available, state.updates]);

  // The latest request, and the step a plan leads to. Results of older requests are dropped.
  const request = useRef<{
    id: number;
    kind: 'check' | 'plan' | 'apply';
    next?: StepId;
    /** The screen a plan was made from, to go back to with the error if it fails. */
    from?: Screen;
  } | null>(null);
  const nextId = useRef(Date.now());
  const send = (
    kind: 'check' | 'plan' | 'apply',
    payload: Record<string, unknown>,
    next?: StepId,
    from?: Screen,
  ) => {
    nextId.current += 1;
    request.current = { id: nextId.current, kind, next, from };
    // A check is a plan of the import alone, with the kept config. It's never applied.
    postToPlugin(kind === 'apply' ? 'apply' : 'plan', {
      requestId: nextId.current,
      ...payload,
    });
  };

  // The check, in the file mode: once the plugin has said what the file has, the theme is planned with the config
  // kept in the file, if there is one, to see if an import would change anything.
  const checkSent = useRef(false);
  useEffect(() => {
    if (mode !== 'file' || checkSent.current) return;
    if (available === null || hasTheme === null) return;
    checkSent.current = true;
    if (hasTheme && lastImport) {
      send('check', {
        config: lastImport.config,
        migrationIds: [],
        decisions: {},
      });
    } else {
      update({ themeCheck: { kind: 'none' } });
    }
  });

  // What the file needs, once checked. The parts it needs are ticked, once, so the user's choice is kept after that.
  const needs =
    state.themeCheck && available && hasTheme !== null
      ? fileNeeds({
          hasTheme,
          lastImport,
          themeCheck: state.themeCheck,
          available,
        })
      : null;
  const scopeSet = useRef(mode !== 'file');
  useEffect(() => {
    if (scopeSet.current || !needs) return;
    scopeSet.current = true;
    update({
      scope: { import: needs.import.needed, update: needs.update.needed },
    });
  });

  // The updates to run, in release order.
  const updateIds = (available ?? [])
    .filter(({ id }) => state.updates?.includes(id))
    .map(({ id }) => id);

  const plan = (
    decisions: Decisions,
    next: StepId,
    notice?: string,
    from: Screen = state.screen,
  ) => {
    update({ screen: 'planning', progress: null, error: undefined, notice });
    send(
      'plan',
      {
        ...(state.scope.import && { config }),
        migrationIds: state.scope.update ? updateIds : [],
        decisions,
      },
      next,
      from,
    );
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
        } else if (msg.type === 'plan-result' && current.kind === 'check') {
          const blockers = msg.blockers ?? [];
          update({
            progress: null,
            themeCheck:
              msg.status === 'error' || !msg.planId
                ? { kind: 'failed', message: msg.message ?? 'Unknown error' }
                : blockers.length > 0
                  ? { kind: 'failed', message: blockers.join(' ') }
                  : {
                      kind: 'planned',
                      changes: previewChanges(msg.changes ?? []).length,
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
            update({
              plan: {
                planId: msg.planId,
                warnings: msg.warnings ?? [],
                changes: previewChanges(msg.changes ?? []),
                questions,
                migrations,
              },
              // Going forward, questions are asked first; answering them leads to the preview.
              screen:
                current.next === 'decisions' && questions.length > 0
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

  // Going forward from a step that collects input: to the next one, or, after the last, plan the preview.
  const forward = (from: StepId) => {
    const next = steps[steps.indexOf(from) + 1];
    if (next === 'import' || next === 'updates') {
      update({ screen: next, error: undefined });
    } else {
      plan(decisions, 'decisions');
    }
  };

  const nothingChosen =
    !scope.import && (!scope.update || updateIds.length === 0);
  const checking = screen === 'check' && !needs;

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
      case 'check':
        return (
          <>
            {goBack}
            <div className='footer-actions'>
              <Button
                data-color='accent'
                disabled={checking || nothingChosen}
                onClick={() => forward('check')}
              >
                Continue
              </Button>
            </div>
          </>
        );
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
                  forward('import');
                }}
              >
                Continue
              </Button>
            </div>
          </>
        );
      case 'updates':
        return (
          <>
            {goBack}
            <div className='footer-actions'>
              <Button
                data-color='accent'
                disabled={nothingChosen}
                onClick={() => forward('updates')}
              >
                Continue
              </Button>
            </div>
          </>
        );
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
              {result?.failed ? 'Back to start' : 'Go back'}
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
      case 'check':
        if (!needs) {
          return (
            <ImportingView
              title='Checking your file'
              progress={state.progress}
              hint='Nothing in the file changes.'
            />
          );
        }
        return (
          <div className='wizard-view'>
            {header}
            <Paragraph>
              {needs.import.needed || needs.update.needed
                ? 'This is what the file needs. The parts it needs are ticked, and you can change that.'
                : 'Your file is up to date. Tick a part to update it anyway.'}
            </Paragraph>
            {hasTheme && lastImport && (
              <KeptConfigCard lastImport={lastImport}>
                The plugin keeps it in this file. Your theme was compared with
                it, and it’s filled in if you import.
              </KeptConfigCard>
            )}
            <Fieldset>
              <Fieldset.Legend>What to update</Fieldset.Legend>
              <Checkbox
                label='Import theme'
                description={needs.import.text}
                checked={scope.import}
                onChange={(event) =>
                  update({
                    scope: { ...scope, import: event.target.checked },
                  })
                }
              />
              <Checkbox
                label='Update UI kit components'
                description={needs.update.text}
                checked={scope.update}
                disabled={!available || available.length === 0}
                onChange={(event) =>
                  update({
                    scope: { ...scope, update: event.target.checked },
                  })
                }
              />
            </Fieldset>
          </div>
        );
      case 'import':
        return (
          <div className='wizard-view'>
            {header}
            <ImportView
              value={config}
              onChange={onConfigChange}
              lastImport={lastImport}
            />
          </div>
        );
      case 'updates':
        return (
          <div className='wizard-view'>
            {header}
            <Paragraph>
              An update changes which variables the UI kit’s components use, to
              match a release of the UI kit. The ones this file needs are
              ticked.
            </Paragraph>
            {available && available.length > 0 ? (
              <UpdateList
                available={available}
                chosen={state.updates ?? []}
                onChange={(updates) => update({ updates })}
              />
            ) : (
              <Paragraph>There are no UI kit updates yet.</Paragraph>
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
                  : `${couldntRun.length === 1 ? 'A UI kit update' : 'Some UI kit updates'} couldn’t run: ${couldntRun.join(', ')}. See what has changed for why.`),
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
                    ' Undo in Figma also takes back the whole update.'}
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

/** Every UI kit update, the ones the file needs first and ticked. The user chooses which to run in this update. */
function UpdateList({
  available,
  chosen,
  onChange,
}: {
  available: MigrationInfo[];
  chosen: string[];
  onChange: (chosen: string[]) => void;
}): React.JSX.Element {
  return (
    <Fieldset>
      <Fieldset.Legend>Updates to apply</Fieldset.Legend>
      {sortUpdates(available).map((migration) => (
        <Checkbox
          key={migration.id}
          label={migration.title}
          description={`${migration.description} ${updateStatus(migration, formatDate)}`}
          checked={chosen.includes(migration.id)}
          onChange={(event) =>
            onChange(
              event.target.checked
                ? [...chosen, migration.id]
                : chosen.filter((id) => id !== migration.id),
            )
          }
        />
      ))}
    </Fieldset>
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
  import: { title: 'Import theme', icon: <PaletteIcon /> },
  update: { title: 'UI kit updates', icon: <RocketIcon /> },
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
