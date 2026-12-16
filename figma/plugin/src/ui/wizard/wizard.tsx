import { Button, Paragraph } from '@digdir/designsystemet-react';
import { version } from '../../../package.json';
import type { MigrationInfo, Unfinished } from '../../types';
import layout from '../layout.module.css';
import { ChooseStep } from './choose/choose';
import { DoneStep } from './done/done';
import { ImportView } from './import/import';
import { formatLog } from './log/copy-log';
import { CopyLogButton } from './log/import-log';
import { LogStep } from './log/log';
import { notifications } from './log/notifications';
import { PreviewStep } from './preview';
import { ProgressView } from './progress/progress';
import { StepHeader } from './step-header';
import { STEP_TITLES, type WizardMode } from './steps';
import { useWizard, type WizardApi } from './use-wizard';
import classes from './wizard.module.css';

/** A step's view: the app's scrolling view, with the wizard's spacing. */
const viewClass = `${layout.view} ${classes.view}`;

/**
 * The flow as App's main area and footer: each screen, the step's buttons, and where the user is. The state is in
 * `useWizard`. Give it a new `key` to start it over.
 */
export function Wizard({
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
}): React.JSX.Element {
  const wizard = useWizard({ mode, available, config, onExit });
  const { state, step, count } = wizard;
  const { screen, scope, result } = state;

  const header = (
    <StepHeader
      title={STEP_TITLES[step]}
      count={count}
      unfinished={wizard.isFirstStep ? unfinished : undefined}
      onDismissUnfinished={onDismissUnfinished}
      error={state.error}
    />
  );

  const main = (() => {
    switch (screen) {
      case 'updates':
        return (
          <div className={viewClass}>
            {header}
            <ChooseStep
              available={available}
              listError={listError}
              onChoose={wizard.choose}
            />
          </div>
        );
      case 'import':
        return (
          <div className={viewClass}>
            {header}
            {mode === 'update' && (
              <Paragraph>
                {wizard.chosenTitle
                  ? `“${wizard.chosenTitle}”`
                  : 'This migration'}{' '}
                uses variables from a newer config. Add your config, and it’s
                imported together with the migration.
              </Paragraph>
            )}
            <ImportView value={config} onChange={onConfigChange} />
          </div>
        );
      case 'planning':
        return (
          <ProgressView
            title='Preparing the preview'
            progress={state.progress}
            hint='Nothing in the file changes yet.'
          />
        );
      case 'preview':
        return (
          <div className={viewClass}>
            {header}
            <PreviewStep
              mode={mode}
              imported={scope.import}
              plan={state.plan}
              notice={state.notice}
            />
          </div>
        );
      case 'applying':
        return (
          <ProgressView
            title='Updating the file'
            progress={state.progress}
            hint='Keep this window open until it’s done.'
          />
        );
      case 'done':
        return result ? (
          <DoneStep
            result={result}
            imported={scope.import}
            onShowLog={wizard.showLog}
          />
        ) : (
          <span />
        );
      case 'log':
        return result ? (
          <div className={viewClass}>
            <LogStep
              result={result}
              imported={scope.import}
              showTimings={showTimings}
              error={state.error}
            />
          </div>
        ) : (
          <span />
        );
    }
  })();

  return (
    <>
      <main>{main}</main>
      {/* Stays mounted across steps, so screen readers announce the outcome when the step changes. */}
      <div className='ds-sr-only' role='status'>
        {wizard.status}
      </div>
      <footer className={layout.stepsFooter}>
        <FooterButtons wizard={wizard} onExit={onExit} />
        {count && (
          <Paragraph data-size='sm' className={layout.footerStep} aria-hidden>
            {count}
          </Paragraph>
        )}
      </footer>
    </>
  );
}

/** The step's buttons in the footer: back on the left, the step's actions on the right. */
function FooterButtons({
  wizard,
  onExit,
}: {
  wizard: WizardApi;
  onExit: () => void;
}): React.JSX.Element {
  const { screen, scope, result } = wizard.state;
  const goBack = (
    <Button data-color='accent' variant='tertiary' onClick={wizard.goBack}>
      {wizard.canGoBack ? 'Go back' : 'Back to start'}
    </Button>
  );
  switch (screen) {
    case 'updates':
      return goBack;
    case 'import':
      return (
        <>
          {goBack}
          <div className={layout.footerActions}>
            <Button data-color='accent' onClick={wizard.continueFromImport}>
              Continue
            </Button>
          </div>
        </>
      );
    case 'preview':
      return (
        <>
          {goBack}
          <div className={layout.footerActions}>
            {/* No plan when checking the file again failed: the error is shown, and there's nothing to apply. */}
            <Button
              data-color='accent'
              disabled={!wizard.state.plan}
              onClick={wizard.apply}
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
            onClick={wizard.closeLog}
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
                <Button data-color='accent' onClick={wizard.tryAgain}>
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
}
