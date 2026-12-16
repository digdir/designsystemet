import { Alert, Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import {
  CheckmarkCircleIcon,
  ChevronRightIcon,
  TasklistIcon,
} from '@navikt/aksel-icons';
import shared from '../../components/shared.module.css';
import layout from '../../layout.module.css';
import { importSummary } from '../log/import-changes';
import { resultSummary } from '../migrations/migrations';
import type { Result } from '../types';
import classes from './done.module.css';
import { couldntRun, doneTitle } from './outcome';

/** The done step: how it went, how to go back, what changed in short, and what to do next. */
export function DoneStep({
  result,
  imported,
  onShowLog,
}: {
  result: Result;
  imported: boolean;
  onShowLog: () => void;
}): React.JSX.Element {
  const failed = couldntRun(result);
  return (
    <FinishedView
      title={doneTitle(result, imported)}
      message={[
        imported && 'Your variables and styles match your config.',
        result.migrations.length > 0 &&
          (failed.length === 0
            ? 'The UI kit’s components are up to date.'
            : `${failed.length === 1 ? 'A migration' : 'Some migrations'} couldn’t run: ${failed.join(', ')}. See what has changed for why.`),
      ]
        .filter(Boolean)
        .join(' ')}
      summary={doneSummary(imported, result)}
      warning={result.warnings.length > 0 || failed.length > 0}
      onShowLog={onShowLog}
      restorePoint={
        result.savedVersion && (
          <Alert data-color='info' className={classes.restore}>
            <span className={shared.alertTitle}>
              Saved before the changes as “{result.savedVersion}”
            </span>
            <Paragraph data-size='sm'>
              To go back, restore it under File → Show version history.
              {!imported &&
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
            Check a few {result.migrations.length > 0 ? 'components' : 'layers'}{' '}
            that use your colors, in Light and Dark.
          </li>
          <li>
            If this file is a library, publish it, so the files that use it get
            the changes.
          </li>
        </ul>
      </section>
    </FinishedView>
  );
}

// Shown when an import or a UI kit update has finished: how to go back, and a card that opens what it changed.
function FinishedView({
  title,
  message,
  summary,
  warning = false,
  onShowLog,
  restorePoint,
  children,
}: {
  title: string;
  message: string;
  /** What changed in short, on the card, e.g. `1,045 changes, 2 warnings`. */
  summary: string;
  /** Whether there are warnings, which colors the summary. */
  warning?: boolean;
  /** Opens what changed. */
  onShowLog: () => void;
  /** How to go back to the version saved before, above the card, so it's seen: testers missed it under the card. */
  restorePoint?: React.ReactNode;
  /** Shown under the card, e.g. what to do next. */
  children?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className={layout.statusView}>
      <CheckmarkCircleIcon
        className={classes.icon}
        data-color='success'
        data-size='lg'
      />
      <Heading level={2} data-size='sm'>
        {title}
      </Heading>
      <Paragraph>{message}</Paragraph>
      {restorePoint}
      <Card asChild className={classes.card}>
        <button type='button' onClick={onShowLog}>
          <span aria-hidden className={shared.cardIcon}>
            <TasklistIcon />
          </span>
          <span className={classes.cardText}>
            <Heading level={3} data-size='xs'>
              See what has changed
            </Heading>
            <Paragraph
              data-size='sm'
              data-color={warning ? 'warning' : undefined}
              className={classes.cardSummary}
            >
              {summary}
            </Paragraph>
          </span>
          <ChevronRightIcon aria-hidden className={classes.cardArrow} />
        </button>
      </Card>
      {children}
    </div>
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
