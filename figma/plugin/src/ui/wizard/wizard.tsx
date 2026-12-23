import { Button, Paragraph } from '@digdir/designsystemet-react';
import { version } from '../../../package.json';
import type { MigrationInfo, Unfinished } from '../../types';
import layout from '../layout.module.css';
import { ChooseStep } from './choose/choose';
import { DoneStep } from './done/done';
import type { ImportViewProps } from './import/import';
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

const viewClass = `${layout.view} ${classes.view}`;

/** The state is in `useWizard`. Give it a new `key` to start it over. */
export function Wizard({
  mode,
  available,
  listError,
  unfinished,
  onDismissUnfinished,
  importView: ImportView,
  config,
  fileName,
  onConfigChange,
  onExit,
  showTimings,
}: {
  mode: WizardMode;
  /** Null until the plugin has listed them. */
  available: MigrationInfo[] | null;
  listError?: string;
  /** Shown on the first step until it's dismissed or another Apply finishes. */
  unfinished?: Unfinished;
  onDismissUnfinished: () => void;
  /** The import step: `ImportView`, or `UploadView` in tests on users. */
  importView: React.ComponentType<ImportViewProps>;
  config: string;
  /** The file the config was uploaded from. */
  fileName?: string;
  onConfigChange: ImportViewProps['onChange'];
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
            <ImportView
              value={config}
              fileName={fileName}
              onChange={onConfigChange}
              onUpload={wizard.clearError}
            />
          </div>
        );
      case 'planning':
        return (
          <ProgressView
            title='Preparing the preview'
            progress={state.progress}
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
